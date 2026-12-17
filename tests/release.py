"""Validate distribution, inline model, gallery and decoded action counts."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import subprocess,json,re,sys
root=Path(__file__).resolve().parents[1]
class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k in ('src','href') and v:
                u=urlsplit(v)
                if not u.scheme and u.path:assert (root/'docs'/u.path/('index.html' if u.path.endswith('/') else '')).is_file(),v
Links().feed((root/'docs/index.html').read_text('utf8'))
for nm in ('Rin','Yura','Solene'):
    d=json.loads((root/'examples'/(nm+'.json')).read_text('utf8'))
    html=(root/'docs/players'/(nm+'.html')).read_text('utf8')
    data=json.JSONDecoder().raw_decode(html.split('const MODEL=',1)[1])[0]
    assert d==data,(nm,'source mismatch')
    assert not re.search(r'<script[^>]+src=',html)
    assert not re.search(r'data:image/[^;,]+;base64,[a-zA-Z0-9+/]{2000}',html)
    report=json.loads((root/'tests/results'/(nm+'.json')).read_text('utf8'))
    parts=len(d['parts']);strokes=sum(len(a['marks']) for a in d['parts'])
    end=parts+strokes;steps=list(range(0,end+1,2))
    if end%2:steps.append(end)
    assert steps==report['replay']['image_actions']
    for mode in ['turn','acting','replay']:
        movie=root/'docs/media'/f'{nm}-{mode}.mp4'
        assert movie.with_suffix('.jpg').is_file()
        out=json.loads(subprocess.check_output(['ffprobe','-v','error','-threads','2','-select_streams','v:0','-count_frames','-show_entries','stream=nb_read_frames,codec_name,r_frame_rate,pix_fmt','-of','json',str(movie)]))['streams'][0]
        expected=(len(steps),16) if mode=='replay' else (480,60 if mode=='turn' else 30)
        assert (int(out['nb_read_frames']),out['r_frame_rate'])==(expected[0],str(expected[1])+'/1')
        assert (out['codec_name'],out['pix_fmt'])==('h264','yuv420p')
    for mode in ['turn','acting','showcase']:
        result=report[mode]
        assert result['nonfinite']==result['badPaths']==0
        assert max(result[k] for k in ['mountError','seam','clear','rod','stress'])<.1
    assert (root/'docs/media'/(nm+'-acting.gif')).read_bytes()[:3]==b'GIF'
    replay=root/'docs/media'/f'{nm}-replay.gif'
    count=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',str(replay)],text=True)
    assert int(count)==len(steps),(nm,'timelapse frame mismatch')
    for readme in ('README.md','README.ko.md'):
        text=(root/readme).read_text('utf8')
        assert text.index('Studio.gif') < text.index('@img2drawing-live2d') < text.index(replay.name)
        assert f'(docs/media/{replay.name})' in text
    print(nm,parts,strokes,len(steps),'frames in replay, all checks passed')
