"""O texto que o narrador lê nos vídeos por região, montado com os números do dia (scripts/numeros.mjs regioes).

As palavras são as do site: "chuva provável" quando pelo menos metade dos institutos prevê chuva, "pode chover" quando
ao menos 1 em cada 4 prevê, "pouca chance" quando é menos que isso ou só garoa e "sem previsão de chuva" quando nenhum
prevê nada. Nada de "vai chover": a "chuva provável" se confirma em 6 ou 7 de cada 10 vezes (docs/CHUVA.md).
"""
import datetime as dt
SEMANA=['segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado','domingo']
MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']
QUANDO={'dawn':'de madrugada','morning':'de manhã','afternoon':'à tarde','evening':'à noite'}
def lista(x): x=list(x); return x[0] if len(x)==1 else ', '.join(x[:-1])+' e '+x[-1]
def data_longa(d,voz=False): d=dt.date.fromisoformat(d); return f"{SEMANA[d.weekday()]}, {('primeiro' if voz else '1º') if d.day==1 else d.day} de {MES[d.month-1]}"
def no_dia(when,date):
    """Se os números são do próprio dia da previsão. Vídeo feito na véspera não pode dizer "hoje": ele roda nos dois dias."""
    return when.split(' às ')[0]==f'{int(date[8:])}/{int(date[5:7])}'
def desde_agora(when,date):
    """O período em que o vídeo começa: o de agora, ou o seguinte quando este já está no fim."""
    h=int(when.split(' às ')[1].rstrip('h'))
    return 'morning' if not no_dia(when,date) or h<10 else 'afternoon' if h<17 else 'evening'
def partes(c,desde):
    """Os períodos que faltam do dia, sem a sobra de um período que já está no fim."""
    ordem=['dawn','morning','afternoon','evening']; return [p for p in c['parts'] if ordem.index(p['key'])>=ordem.index(desde)]
def ceu(cs,desde):
    """O céu de um estado sem chuva: o que mais aparece de dia (ou à noite, quando só falta ela)."""
    v=[p for c in cs for p in partes(c,desde)]; v=[p for p in v if p['key'] in('morning','afternoon')] or v
    v=[{'showers':'cloudy','rain':'cloudy'}.get(p['sky'],p['sky']) for p in v]; return max(('partly','clear','cloudy'),key=v.count)
def onde(s,c): return s['capital'] if c is s['cities'][0] and s.get('capital') else ('no ' if c['name']=='Rio de Janeiro' else 'em ')+c['name']
def em(s,cs):
    a=[onde(s,c) for c in cs]; return lista([a[0]]+[x[3:] if x.startswith('em ') and a[0].startswith('em ') else x for x in a[1:]])
def sujeito(s,c): return 'a capital' if c is s['cities'][0] and s.get('capital') else c['name']
def cap(t): return t[0].upper()+t[1:]
def temperatura(s,i):
    c=s['cities'][0]; q=max(s['cities'],key=lambda x:x['max'])
    if len(s['cities'])==1: return f"Máxima de {c['max']} graus."
    if q['max']==c['max']: return [f"Máxima de {c['max']} graus {onde(s,c)}.",f"{cap(sujeito(s,c))} chega aos {c['max']} graus."][i%2]
    return [f"{cap(sujeito(s,c))} chega aos {c['max']} graus, e {q['name']}, aos {q['max']}.",f"Máxima de {c['max']} graus {onde(s,c)} e de {q['max']} {onde(s,q)}."][i%2]
def quando(chaves,ps,chance=False):
    """Os períodos em palavras. Com manhã, tarde e noite pela frente, os três juntos são o dia todo."""
    if len(chaves)==3==len(ps): return 'a qualquer hora' if chance else 'o dia todo'
    return ' e '.join(QUANDO[k] for k in chaves)
def chuva(c,desde):
    """O que esperar de uma cidade: P (provável), M (pode chover), S (pouca chance) ou F (firme), e em que períodos."""
    ps=partes(c,desde); L=tuple(p['key'] for p in ps if p['a'] in('likely','heavy')); M=tuple(p['key'] for p in ps if p['a']=='maybe')
    return ('P',L) if L else ('M',M) if M else ('S' if any(p['a']=='slim' for p in ps) else 'F',())
def grupos(cs,tipo,desde):
    """Cidades com a mesma chuva nos mesmos períodos ficam juntas; primeiro as de mais períodos."""
    g={}
    for c in cs:
        t,k=chuva(c,desde)
        if t==tipo: g.setdefault(k,[]).append(c)
    return sorted(g.items(),key=lambda x:(-len(x[0]),-len(x[1])))
def estado(s,i,desde):
    """O que dizer de um estado: onde e quando a chuva é provável, onde pode chover, onde o tempo fica firme e o calor."""
    cs=s['cities']; ps=partes(cs[0],desde); P=grupos(cs,'P',desde); M=grupos(cs,'M',desde); f=[]; ja=lambda:'' if f else s['em']+', '
    if not P and not M:
        pouca=any(chuva(c,desde)[0]=='S' for c in cs); k=ceu(cs,desde); hora={'afternoon':'tarde','evening':'noite'}.get(ps[0]['key'],'dia')
        abre={'clear':['céu limpo']*2 if hora=='noite' else [hora+' de sol','o sol predomina'],'partly':['poucas nuvens']*2 if hora=='noite' else ['sol entre nuvens','o sol aparece entre nuvens'],'cloudy':['muitas nuvens','o céu fica nublado']}[k][i%2]
        fecha=(['e pouca chance de chuva','com pouca chance de chuva'] if pouca else ['mas sem previsão de chuva' if k=='cloudy' else 'sem previsão de chuva','e não deve chover'])[i%2]
        return f"{s['em']}, {abre}{', ' if fecha.startswith(('mas','sem','com')) else ' '}{fecha}. {temperatura(s,i)}"
    for n,(k,x) in enumerate(P): f.append(f"{ja()}chuva provável {quando(k,ps)} {em(s,x)}" if not n else f"{em(s,x)}, {quando(k,ps)}")
    forte=[c for c in cs if any(p['a']=='heavy' for p in partes(c,desde))]
    if forte: f.append('a chuva pode ser forte '+em(s,forte))
    if M:
        junto=set(M[0][0]).intersection(*(k for k,_ in M)); x=[c for c in cs if any(c in y for _,y in M)]
        if len(M)==1: f.append(f"{ja()}pode chover {quando(M[0][0],ps,True)} {em(s,x)}")
        elif junto: f.append(f"{ja()}pode chover {em(s,x)}, principalmente {quando([p['key'] for p in ps if p['key'] in junto],ps,True)}")
        else: f.append(f"{ja()}pode chover "+lista([f"{quando(k,ps,True)} {em(s,y)}" for k,y in sorted(M,key=lambda z:[p['key'] for p in ps].index(z[0][0]))]))
    secas=[c for c in cs if chuva(c,desde)[0] in 'SF']; pouca=any(chuva(c,desde)[0]=='S' for c in secas)
    if secas: f.append(f"{em(s,secas)}, {(['a chance de chuva é pequena','há pouca chance de chuva'] if pouca else ['o tempo deve ficar firme','não deve chover'])[i%2]}")
    return ' '.join(cap(x)+'.' for x in f)+' '+temperatura(s,i)
def nomes(cs):
    a=[('no ' if c['name']=='Rio de Janeiro' else 'em ')+c['name'] for c in cs]; return lista([a[0]]+[x[3:] if x[:3]==a[0][:3]=='em ' else x for x in a[1:]])
def panorama(r,desde):
    cs=[c for s in r['states'] for c in s['cities']]; P=[c for c in cs if chuva(c,desde)[0]=='P']; M=[c for c in cs if chuva(c,desde)[0]=='M']; n=len(P)/len(cs)
    ufs=lambda q:lista([s['em'][0].lower()+s['em'][1:] for s in r['states'] if sum(c in P for c in s['cities'])>=q*len(s['cities'])>0]) if any(sum(c in P for c in s['cities'])>=q*len(s['cities']) for s in r['states']) else ''
    q=max(cs,key=lambda c:c['max']); fr=min(cs,key=lambda c:c['min'])
    secas=sum(chuva(c,desde)[0]=='F' for c in cs); firme='Tempo firme' if secas*2>=len(cs)-len(P)-len(M) else 'Pouca chance de chuva'
    if n>=.6: t='Chuva provável na maior parte da região.'
    elif n>=.25: t=f'Chuva provável {ufs(.5)}.' if ufs(.5) and ufs(.5).count(',')<3 else 'Chuva provável em boa parte da região.'
    elif len(P)+len(M)>=.5*len(cs): t='Pode chover em boa parte da região.'+(f' A chuva é mais provável {nomes(P) if len(P)<4 else ufs(.5)}.' if 0<len(P)<4 or ufs(.5) else '')
    elif P: t=f'{firme} na maior parte da região. '+(f'A chuva só é provável {nomes(P)}.' if len(P)<4 else f'A chuva é mais provável {ufs(.01)}.')
    elif M: t=f'{firme} na maior parte da região'+(f'. Pode chover {nomes(M)}.' if len(M)<4 else ', mas pode chover em alguns lugares.')
    else: t=f"{firme} {'em toda a' if secas in (0,len(cs)) else 'na maior parte da'} região."
    o='o Rio de Janeiro' if q['name']=='Rio de Janeiro' else q['name']
    t+=f" E faz muito calor: {o} chega aos {q['max']} graus." if q['max']>=36 else f" A maior temperatura é {nomes([q])}: {q['max']} graus."
    return t+(f" E faz frio: {nomes([fr])}, a mínima é de {fr['min']} graus." if fr['min']<=8 else '')
def manchete(r,desde): return panorama(r,desde).split(' E faz')[0].split(' A maior temp')[0]
SITE='uôrld uéder ponto com ponto bê erre'
SIGA='E siga para ver, todo dia, a previsão de amanhã.'  # o convite do fim: aparece na tela desde o começo do fecho e é dito por último
def roteiro(r,data,desde,vespera):
    x=[{'tipo':'abertura','texto':f"{'Feliz ano novo! ' if data.endswith('01-01') else ''}Previsão do tempo para a {r['name']}, {'neste' if data_longa(data)[0] in 'sd' and data_longa(data).split(',')[0] in ('sábado','domingo') else 'nesta'} {data_longa(data,True)}."},{'tipo':'panorama','texto':panorama(r,desde)}]
    x+=[{'tipo':'estado','uf':s['uf'],'texto':estado(s,i,desde)} for i,s in enumerate(r['states'])]
    x.append({'tipo':'fecho','texto':('Vai chover na virada na sua cidade? ' if vespera else 'E na sua cidade? ')+f'Veja de graça em {SITE}.','siga':SIGA})
    return x
if __name__=='__main__':
    import json,sys  # uso: python3 scripts/roteiro.py <numeros.json> [morning|afternoon|evening]      mostra o texto dos cinco vídeos
    d=json.load(open(sys.argv[1],encoding='utf-8')); de=(sys.argv[2:] or ['morning'])[0]
    for r in d['regions']:
        x=roteiro(r,d['date'],de,d['date'].endswith('12-31')); print('##',r['name'],sum(len(y['texto'].split()) for y in x),'palavras')
        for y in x: print('  ',y.get('uf',y['tipo'][:4]),'|',y['texto'])
