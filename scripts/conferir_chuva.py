"""Confere a chuva de um dia: o que os vídeos disseram para cada cidade e o que os aeroportos registraram.

uso: python3 scripts/conferir_chuva.py <numeros.json> <boletins.txt> [morning afternoon evening]
numeros.json: node scripts/numeros.mjs regioes AAAA-MM-DD (guarde o da hora em que os vídeos saíram).
boletins.txt: uma linha por aeroporto, "SBSP m:6,0,0,29 a:6,1,0,31 e:6,0,0,24" = manhã, tarde e noite, na hora local: boletins, com chuva, com trovoada ou pancada por perto, máxima.
Os boletins vêm do Iowa Environmental Mesonet (https://mesonet.agron.iastate.edu/request/download.phtml, campos wxcodes e tmpc); uma consulta por dia, com todos os aeroportos.
"""
import json, sys
EST={'Manaus':'SBEG','Tefé':'SBTF','Tabatinga':'SBTT','Belém':'SBBE','Santarém':'SBSN','Altamira':'SBHT','Marabá':'SBMA','Macapá':'SBMQ','Oiapoque':'SBOI','Boa Vista':'SBBV','Rio Branco':'SBRB','Cruzeiro do Sul':'SBCZ','Porto Velho':'SBPV','Vilhena':'SBVH','Palmas':'SBPJ','São Luís':'SBSL','Imperatriz':'SBIZ','Teresina':'SBTE','Parnaíba':'SBPB','Fortaleza':'SBFZ','Juazeiro do Norte':'SBJU','Natal':'SBSG','Mossoró':'SBMS','João Pessoa':'SBJP','Campina Grande':'SBKG','Recife':'SBRF','Petrolina':'SBPL','Maceió':'SBMO','Aracaju':'SBAR','Salvador':'SBSV','Porto Seguro':'SBPS','Brasília':'SBBR','Goiânia':'SBGO','Anápolis':'SBAN','Cuiabá':'SBCY','Barra do Garças':'SBBW','Campo Grande':'SBCG','Corumbá':'SBCR','São Paulo':'SBSP','Santos':'SBST','Campinas':'SBKP','Ribeirão Preto':'SBRP','Presidente Prudente':'SBDN','Rio de Janeiro':'SBGL','Cabo Frio':'SBCB','Campos dos Goytacazes':'SBCP','Belo Horizonte':'SBBH','Uberlândia':'SBUL','Montes Claros':'SBMK','Vitória':'SBVT','Curitiba':'SBBI','Londrina':'SBLO','Foz do Iguaçu':'SBFI','Florianópolis':'SBFL','Joinville':'SBJV','Chapecó':'SBCH','Porto Alegre':'SBPA','Caxias do Sul':'SBCX','Santa Maria':'SBSM','Pelotas':'SBPK'}
DIZ={'heavy':'chuva forte','likely':'chuva provável','maybe':'pode chover','slim':'pouca chance','dry':'sem chuva'}; LETRA={'morning':'m','afternoon':'a','evening':'e'}
def main(numeros,boletins,*partes):
    viu={l[:4]:{p[0]:list(map(float,p[2:].split(','))) for p in l.split()[1:]} for l in open(boletins,encoding='utf-8') if l.strip()}
    grupos,maximas={},[]
    for c in (c for r in json.load(open(numeros,encoding='utf-8'))['regions'] for s in r['states'] for c in s['cities']):
        o=viu.get(EST.get(c['name']),{})
        if 'a' in o and o['a'][0]>=4: maximas.append(c['max']-max(v[3] for v in o.values()))
        for p in c['parts']:
            v=o.get(LETRA.get(p['key']))
            if v and v[0]>=3 and (not partes or p['key'] in partes): grupos.setdefault(p['a'],[]).append((c['name'],v[1]>0,v[1]+v[2]>0))
    for k,nome in DIZ.items():
        g=grupos.get(k,[])
        if g: print(f"{nome}: {len(g)} · choveu em {sum(x[1] for x in g)} ({100*sum(x[1] for x in g)/len(g):.0f}%) · choveu ou passou perto em {sum(x[2] for x in g)} · choveu: {', '.join(x[0] for x in g if x[1]) or 'nenhuma'}")
    if maximas: print(f"máxima em {len(maximas)} cidades: erro médio de {sum(map(abs,maximas))/len(maximas):.1f}°, diferença média de {sum(maximas)/len(maximas):+.1f}°")
if __name__=='__main__':
    if len(sys.argv)<3: sys.exit(__doc__)
    main(*sys.argv[1:])
