"""Confere a narração sem ouvido humano: transcreve o áudio final (voz + trilha), frase por frase, e mostra onde o que se ouve difere do texto.

uso: python3 scripts/ouvir_tema.py <tema> longo|curto <video.mp4 ou som.wav>
Precisa de `pip install sherpa-onnx` e da pasta do modelo (639 MB, aberto): https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.tar.bz2
Aponte a pasta em WW_OUVIDO. Números por extenso e nomes de cidade sempre aparecem como diferença: olhar só o que muda o sentido."""
import sys, os, subprocess, re, difflib, unicodedata, numpy as np
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import sherpa_onnx
nome,qual,arq=sys.argv[1:4]
from video_tema import montar,tema
M=tema(nome); LONGO,CURTO=M.LONGO,M.CURTO; D,_,dur=montar(M,qual); T=D['T']
y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',arq,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
m=os.environ.get('WW_OUVIDO','/tmp/ww/asr/sherpa-onnx-whisper-small')+'/small-'
r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=m+'encoder.int8.onnx',decoder=m+'decoder.int8.onnx',tokens=m+'tokens.txt',language='pt',task='transcribe',num_threads=2)
def n(s): s=unicodedata.normalize('NFD',s.lower()); s=''.join(c for c in s if unicodedata.category(c)!='Mn'); return re.sub(r'[^a-z0-9 ]',' ',s).split()
for k,_,s in (LONGO if qual=='longo' else CURTO):
    a,b=T[k]; st=r.create_stream(); st.accept_waveform(16000,y[int((a-.15)*16000):int((b+.25)*16000)]); r.decode_stream(st); o=st.result.text.strip()
    q=difflib.SequenceMatcher(None,n(s),n(o)).ratio(); print(f'{k} {q:.2f}',('| '+s+'\n        > '+o) if q<.93 else '',flush=True)
