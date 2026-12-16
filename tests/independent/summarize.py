"""Summarize review.py output for independently built players."""
from pathlib import Path
import argparse,json,math
p=argparse.ArgumentParser()
p.add_argument('results',type=Path)
p.add_argument('out',type=Path)
args=p.parse_args()
def summarize(doc):
 rows=doc['rows']
 assert len(rows)==135
 values=[e['full'] for r in rows for e in r['eyes']]
 # Measure true pupil centers in artwork coordinates at neutral yaw and pitch.
 neutral=[r for r in rows if r['pose']['yaw']==r['pose']['pitch']==0]
 def centered(dx,dy,i):
  return next(r['eyes'][i] for r in neutral if (r['pose']['gazeX'],r['pose']['gazeY'])==(dx,dy))
 motion=[dict(x=round(centered(1,0,i)['x']-centered(-1,0,i)['x'],3),
              y=round(centered(0,1,i)['y']-centered(0,-1,i)['y'],3))for i in range(2)]
 assert min(min(pair.values()) for pair in motion)>0
 corners={}
 for i,side in enumerate(('L','R')):
  worst=min(rows,key=lambda r:r['eyes'][i]['full'])
  corners[side]=dict(minimum=worst['eyes'][i]['full'],at=worst['pose'])
 gaze=dict(poses=len(rows),apertureMin=min(e['aperture']for r in rows for e in r['eyes']),
           pupilMin=min(values),pupilBelow65=sum(v<.65 for v in values),
           pupilBelow80=sum(v<.8 for v in values),worst=corners,travelPx=motion,
           closedHigh=max(e['full'] for r in doc['top'] if r['pose'].get('blinkL')==1 for e in r['eyes']))
 t=doc['temporal']
 cases=['orbit','acting','reversal']
 normal=[t[k]for k in cases]
 samples=normal+t['rates']
 profiles=dict(endpointCount=t['nPoints'],layerCount=t['layers'],
   samples=sum(k['evaluated']for k in normal),nonfinite=sum(k['nonfinite']for k in samples),
   surfaceMaxPx=max(k['contactMax']for k in samples),guideMaxPx=max(k['rodMax']for k in samples),
   stepAt6Px={k:t[k]['peaks']['stepAtSix']['value']for k in cases[:2]},
   secondDiffMaxPx={k:t[k]['peaks']['secondDifference']['value']for k in cases},
   loopMaxPx=max(k['loopError']for k in normal),
   comparedTimes=t['rates'][0]['evaluated'],
   deltaTo60Px={str(k['hz']):k['peaks']['deltaTo60']['value']for k in t['rates']})
 report={'sha256':doc['sha256'],'gaze':gaze,'motion':profiles,'editor':doc['editor'],'pageErrors':doc['errors']}
 if doc.get('arm'):
  a=doc['arm'];report['brimContact']=dict(poses=a['N'],maxDriftPx=a['maxDrift'],outsideEither=a['miss'],
    overlapPx2=[a['coverageMin']['area'],a['coverageMax']['area']],segmentScale=[[round(x,5)for x in r]for r in a['segments']])
 return report
results={}
for f in sorted(args.results.glob('*/report.json')):
 d=json.loads(f.read_text());results[d['model']]=summarize(d)
assert results
args.out.write_text(json.dumps(results,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
for k,r in results.items():
 print(k,r['gaze']['pupilMin'],r['gaze']['pupilBelow65'],r['gaze']['closedHigh'],r['motion'],r.get('brimContact',''))
