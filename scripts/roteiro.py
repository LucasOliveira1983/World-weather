"""O texto que o narrador lê nos vídeos por região, montado com os números do dia (scripts/numeros.mjs regioes).

As palavras são as do site: "chuva provável" quando pelo menos metade dos institutos prevê chuva, "pode chover" quando
ao menos 1 em cada 4 prevê, "pouca chance" quando é menos que isso e "sem previsão de chuva" quando nenhum prevê.
"""
import datetime as dt
SEMANA=['segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado','domingo']
MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']
QUANDO={'dawn':'de madrugada','morning':'de manhã','afternoon':'à tarde','evening':'à noite'}
def lista(x): x=list(x); return x[0] if len(x)==1 else ', '.join(x[:-1])+' e '+x[-1]
def data_longa(d,voz=False): d=dt.date.fromisoformat(d); return f"{SEMANA[d.weekday()]}, {('primeiro' if voz else '1º') if d.day==1 else d.day} de {MES[d.month-1]}"
def partes(c,desde):
    """Os períodos que faltam do dia, sem a sobra de um período que já está no fim."""
    ordem=['dawn','morning','afternoon','evening']; return [p for p in c['parts'] if ordem.index(p['key'])>=ordem.index(desde)]
def ceu(cs,desde):
    v=[partes(c,desde)[0]['sky'] for c in cs]; v=[{'showers':'cloudy','rain':'cloudy'}.get(s,s) for s in v]; return max(('partly','clear','cloudy'),key=v.count)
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
def estado(s,i,desde):
    """O que dizer de um estado: a chuva por período, onde o tempo fica firme e o calor."""
    cs=s['cities']; ps=[p['key'] for p in partes(cs[0],desde)]; em_uf=s['em']
    por=lambda k,*a:[c for c in cs if any(p['key']==k and p['a'] in a for p in partes(c,desde))]
    prov={k:por(k,'likely','heavy') for k in ps}; pode={k:por(k,'maybe') for k in ps}; f=[]; ditas=[]
    if not any(prov.values()) and not any(pode.values()):
        votos=sum(p['yes'] for c in cs for p in partes(c,desde)); k=ceu(cs,desde); tarde='afternoon'==ps[0]
        abre={'clear':['tarde de sol' if tarde else 'dia de sol','o sol predomina'],'partly':['sol entre nuvens','o sol aparece entre nuvens'],'cloudy':['muitas nuvens','o céu fica nublado']}[k][i%2]
        fecha=(['e pouca chance de chuva','com pouca chance de chuva'] if votos else ['mas sem previsão de chuva' if k=='cloudy' else 'sem previsão de chuva','e não deve chover'])[i%2]
        junta=', ' if fecha.startswith(('mas','sem','com')) else ' '
        return f"{em_uf}, {abre}{junta}{fecha}. {temperatura(s,i)}"
    a=ps[0]; b=ps[1] if len(ps)>1 else None; ja=lambda:em_uf+', ' if not f else ''
    if prov[a]:
        iguais=b and [c['name'] for c in prov[a]]==[c['name'] for c in prov[b]]
        f.append(f"{ja()}chuva provável {QUANDO[a]}{' e '+QUANDO[b] if iguais else ''} {em(s,prov[a])}"); ditas+=prov[a]
    else: iguais=False
    so=[c for c in pode[a] if c not in prov[a]]
    if so:
        depois=b and [c for c in prov[b] if c in so]
        f.append(f"{ja()}pode chover {'também ' if f else QUANDO[a]+' '}{em(s,so)}"); ditas+=so
    if b and prov[b] and not iguais:
        segue=all(c in prov[a] for c in prov[b]); f.append(f"{ja()}{QUANDO[b]}, {'a chuva continua' if segue and prov[a] else 'chuva provável'} {em(s,prov[b])}"); ditas+=prov[b]
    novas=[]
    if b:
        novas=[c for c in pode[b] if c not in ditas]
        if novas: f.append(f"{ja()}{'' if f and QUANDO[b] in f[-1] and f[-1].startswith(QUANDO[b]) else QUANDO[b]+', '}pode chover {em(s,novas)}"); ditas+=novas
    secas=[c for c in cs if c not in ditas]
    if secas: f.append(f"{em(s,secas)}, o tempo deve ficar firme")
    if b and pode[b] and not prov[b] and prov[a] and all(c in pode[b] for c in prov[a]) and not novas: f.append(f"{QUANDO[b]}, ainda pode chover{' '+em(s,pode[b]) if secas else ''}")
    return ' '.join(cap(x)+'.' for x in f)+' '+temperatura(s,i)
def panorama(r,desde):
    cs=[(s,c) for s in r['states'] for c in s['cities']]; m=lambda c,*a:any(p['a'] in a for p in partes(c,desde))
    chove=[(s,c) for s,c in cs if m(c,'likely','heavy')]; n=len(chove)/len(cs); s0,q=max(cs,key=lambda x:x[1]['max'])
    if n>=.6: t='Dia de chuva na maior parte da região.'
    elif n>=.25:
        e=[s['em'] for s in r['states'] if sum(m(c,'likely','heavy') for c in s['cities'])*2>=len(s['cities'])]
        t='A chuva aparece '+lista([x[0].lower()+x[1:] for x in e])+'.' if e else 'A chuva aparece em parte da região.'
    elif chove: t=f"Tempo firme na maior parte da região. A chuva só é provável {lista([('no ' if c['name']=='Rio de Janeiro' else 'em ')+c['name'] for _,c in chove])}."
    else: t='Tempo firme em toda a região.'
    onde_q=('o Rio de Janeiro' if q['name']=='Rio de Janeiro' else q['name'])
    return t+(f" E faz muito calor: {onde_q} chega aos {q['max']} graus." if q['max']>=36 else f" A maior temperatura é {'no ' if q['name']=='Rio de Janeiro' else 'em '}{q['name']}: {q['max']} graus.")
SITE='uôrld uéder ponto com ponto bê erre'
def roteiro(r,data,desde,vespera):
    x=[{'tipo':'abertura','texto':f"Previsão do tempo para a {r['name']}, {'neste' if data_longa(data)[0] in 'sd' and data_longa(data).split(',')[0] in ('sábado','domingo') else 'nesta'} {data_longa(data,True)}."},{'tipo':'panorama','texto':panorama(r,desde)}]
    x+=[{'tipo':'estado','uf':s['uf'],'texto':estado(s,i,desde)} for i,s in enumerate(r['states'])]
    x.append({'tipo':'fecho','texto':('Vai chover na virada na sua cidade? ' if vespera else 'E na sua cidade? ')+f'Veja de graça em {SITE}.'})
    return x
if __name__=='__main__':
    import json,sys
    d=json.load(open(sys.argv[1],encoding='utf-8'))
    for r in d['regions']:
        x=roteiro(r,d['date'],'afternoon',d['date'].endswith('12-31')); print('##',r['name'],sum(len(y['texto'].split()) for y in x),'palavras')
        for y in x: print('  ',y.get('uf',y['tipo'][:4]),'|',y['texto'])
