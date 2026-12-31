"""A voz dos vídeos: Kokoro (código e modelo abertos, licença Apache 2.0), em português do Brasil. Roda no computador, sem custo e sem conta.

uso: from voz import falar; onda = falar('Bom dia.')     onda em 24 kHz, mono
Precisa de: pip install kokoro-onnx soundfile. Na primeira vez baixa o modelo (cerca de 350 MB) para WW_VOZ (padrão: ~/.cache/ww-voz).
"""
import hashlib, os, urllib.request
from pathlib import Path
import numpy as np
BASE='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'; PASTA=Path(os.environ.get('WW_VOZ',Path.home()/'.cache/ww-voz')); SR=24000; VOZ='pm_alex'; RITMO=1.1
_k=None
def _modelo():
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        PASTA.mkdir(parents=True,exist_ok=True)
        for f in ('kokoro-v1.0.onnx','voices-v1.0.bin'):
            if not (PASTA/f).exists(): urllib.request.urlretrieve(BASE+f,PASTA/(f+'.parte')); (PASTA/(f+'.parte')).rename(PASTA/f)
        _k=Kokoro(str(PASTA/'kokoro-v1.0.onnx'),str(PASTA/'voices-v1.0.bin'))
    return _k
def falar(texto):
    """A mesma frase não é gerada duas vezes: o resultado fica guardado."""
    g=PASTA/'falas'/(hashlib.sha1(f'{VOZ}|{RITMO}|{texto}'.encode()).hexdigest()+'.npy')
    if g.exists(): return np.load(g)
    y,sr=_modelo().create(texto,voice=VOZ,speed=RITMO,lang='pt-br'); assert sr==SR
    fora=np.flatnonzero(np.abs(y)>.004); y=y[max(0,fora[0]-int(.04*SR)):fora[-1]+int(.12*SR)].astype('float32')  # sem silêncio nas pontas
    g.parent.mkdir(parents=True,exist_ok=True); np.save(g,y); return y
