"""O título e a legenda de cada vídeo do dia, com os mesmos números da narração, e o videos.json que a página /videos lê.

uso: python3 scripts/legenda.py <numeros.json>            mostra os textos
     python3 scripts/legenda.py <numeros.json> <pasta>    põe o dia no nome dos vídeos da pasta e grava <pasta>/videos.json
"""
import json, sys
from pathlib import Path
from roteiro import chuva, data_longa, desde_agora, lista, manchete, no_dia, nomes
# Na descrição de um Short o endereço não vira link; o do perfil do canal, sim.
PERFIL='em www.worldweather.com.br: toque no nome do canal e abra o link do perfil'
TAGS={'norte':'regiaonorte manaus belem palmas','nordeste':'nordeste salvador recife fortaleza','centro-oeste':'centrooeste brasilia goiania cuiaba','sudeste':'sudeste saopaulo riodejaneiro minasgerais','sul':'regiaosul curitiba florianopolis portoalegre'}
def curta(d): return f"{'1º' if d[8:]=='01' else int(d[8:])}/{int(d[5:7])}"
def no(r): return 'no '+r['name'].replace('Região ','')
def do_dia(data): return data_longa(data).split(", ")[1]  # 1º de janeiro
def titulo(r,data,hoje=True): return f"Previsão do tempo {no(r)} {'hoje, '+curta(data) if hoje else 'em '+do_dia(data)} ({lista(s['uf'] for s in r['states'])})"  # a região logo no começo: as listas cortam o fim do título
def abre(r,data,hoje): return f"Previsão do tempo {'de hoje, '+curta(data) if hoje else 'para '+do_dia(data)}, {no(r)}:"
def legenda(r,data,desde,hoje=True,onde='no link da bio',convite='➕ Siga para ver, todo dia, a previsão de amanhã.'):
    """Primeiro a frase do dia (é o que aparece antes do "mais"), depois as cidades, que também servem de palavra de busca."""
    cs=[c for s in r['states'] for c in s['cities']]; m=manchete(r,desde); q=max(cs,key=lambda c:c['max']); f=min(cs,key=lambda c:c['min'])
    linhas=[(rot,[c['name'] for c in cs if chuva(c,desde)[0]==t]) for t,rot in (('P','🌧️ Chuva provável'),('M','🌦️ Pode chover'),('S','🌤️ Pouca chance de chuva'),('F','⛅ Tempo firme'))]
    return '\n'.join([f"{abre(r,data,hoje)} {m[0].lower()+m[1:]}",'',*(f'{rot}: {lista(x)}' for rot,x in linhas if x),f"🌡️ Máxima de {q['max']}° {nomes([q])} e mínima de {f['min']}° {nomes([f])}",'',f'A sua cidade não apareceu? Veja de graça {onde}.',convite,'','#previsaodotempo '+' '.join('#'+t for t in TAGS[r['id']].split())])
def tudo(d,pasta=None):
    data=d['date']; desde=desde_agora(d['when'],data); hoje=no_dia(d['when'],data); v=[]
    for r in d['regions']:
        x={'id':r['id'],'name':r['name'],'title':titulo(r,data,hoje),'caption':legenda(r,data,desde,hoje),'youtube':legenda(r,data,desde,hoje,PERFIL,'➕ Inscreva-se para ver, todo dia, a previsão de amanhã.'),
           'chaves':[abre(r,data,h) for h in (True,False)]}  # como começa a legenda deste dia e região: é assim que scripts/postar.mjs sabe o que já foi postado
        if pasta:
            de,para=pasta/f"previsao-{r['id']}",pasta/f"previsao-{r['id']}-{data}"
            if not de.with_suffix('.mp4').exists(): continue  # a região que falhou fica de fora
            for f in ('.mp4','.jpg'): de.with_suffix(f).rename(para.with_name(para.name+f))
            mp4=para.with_name(para.name+'.mp4'); x|={'file':mp4.name,'poster':para.name+'.jpg','seconds':json.loads(de.with_suffix('.json').read_text())['seconds'],'mb':round(mp4.stat().st_size/1e6)}; de.with_suffix('.json').unlink()
        v.append(x)
    dl=data_longa(data); return {'date':data,'day':dl[0].upper()+dl[1:],'when':d['when'],'videos':v}
if __name__=='__main__':
    if len(sys.argv)<2: sys.exit(__doc__)
    d=json.load(open(sys.argv[1],encoding='utf-8'))
    if len(sys.argv)>2:
        pasta=Path(sys.argv[2]); x=tudo(d,pasta)
        if not x['videos']: sys.exit('nenhum vídeo na pasta')
        (pasta/'videos.json').write_text(json.dumps(x,ensure_ascii=False,indent=1),encoding='utf-8'); print(x['day'],[(v['file'],v['seconds'],v['mb']) for v in x['videos']])
    else:
        for v in tudo(d)['videos']: print('##',v['title'],'\n'+v['caption'],f"\n({len(v['caption'])} caracteres)\n")
