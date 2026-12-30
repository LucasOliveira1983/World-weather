// Roda antes da primeira pintura, para nada piscar nem pular:
// - tema: o site é claro para todo mundo, mesmo com o aparelho no modo escuro; o escuro é só para quem tocou na lua;
// - boas-vindas já fechadas somem; quem tem locais salvos já encontra o espaço da barra deles.
export const FIRST_PAINT = `(function(){var d=document.documentElement.dataset;d.theme="light";try{var g=function(k){return localStorage.getItem(k)};if(g("ww-theme")==="dark")d.theme="dark";if(g("ww-welcome")==="1")d.welcome="off";if((g("ww-favs")||"[]").length>2)d.favs="on"}catch(e){}})()`;
