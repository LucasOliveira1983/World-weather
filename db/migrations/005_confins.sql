-- O ponto do aeroporto de Confins (a 38 km de BH) se chamava "Belo Horizonte" e ficava repetido
-- no mapa depois que BH entrou como capital (seed_cities.py). Ele continua: serve à verificação com METAR.
update watch_points w
   set name = 'Confins'
  from airports a
 where a.point_id = w.id and a.icao = 'SBCF' and w.name <> 'Confins';
