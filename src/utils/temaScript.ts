// Compartilhado entre o layout (servidor) e o hook useTema (cliente).

export const CHAVE_TEMA = 'aprendendocomamor_tema';

/**
 * Executado no <head> antes da pintura, para aplicar o tema salvo sem "piscar".
 * Sem preferência salva, segue o tema do sistema do aparelho.
 */
export const SCRIPT_TEMA_INICIAL = `(function(){try{var t=localStorage.getItem('${CHAVE_TEMA}');if(t==='escuro'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;
