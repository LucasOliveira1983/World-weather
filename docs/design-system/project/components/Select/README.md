# Select

Menu de escolha única, para quando há mais opções do que cabem à vista ou a escolha é secundária: quantos dias mostrar, como combinar os institutos.

## Regras
- **A seta nunca encosta na borda.** Ela fica a 15px do limite do campo, com 40px livres à direita do texto. O desenho é nosso (`appearance: none`), igual em todos os navegadores.
- Altura 44px (`tap-min`), borda `line-strong`, cantos `radius-md`, fundo `surface`, texto `small` em `ink`.
- O rótulo fica à esquerda, em `muted`, e tocar nele abre o menu.
- Até 4 opções que mudam a mesma vista pedem um `SegmentedControl`, com tudo à vista.
