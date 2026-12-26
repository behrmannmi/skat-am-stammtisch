import asyncio,os,io,json,subprocess
from PIL import Image,ImageDraw
from playwright.async_api import async_playwright
G=os.path.abspath('kde/src/carddecks/svg-xskat-german/german.svg');I=os.path.dirname(G)+'/images/'
W=208
subprocess.run(['node','-e',"import('./sk.mjs').then(m=>require('fs').writeFileSync('sk.json',JSON.stringify(m.bySymbol)))"],check=True)
sk=json.load(open('sk.json'));SU='♦♥♠♣';RK=['7','8','9','Q','K','10','A','J']
LET={'J':'M1 1V17H5a4 4 0 0 0 4-4V13a4 4 0 0 0-4-4.300H1M5 8.700a3.500 3.500 0 0 0 3.500-3.500V4.500A3.500 3.500 0 0 0 5 1H1','Q':'M1 1V17H4a5 5 0 0 0 5-5V6a5 5 0 0 0-5-5z'}
async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
  p=await b.new_page(viewport={'width':1872,'height':1120},device_scale_factor=W/144);await p.goto('file://'+G);im=Image.open(io.BytesIO(await p.screenshot())).convert('RGB')
  print(im.size);cw,ch=im.width/13,im.height/5;H=round(ch);s=Image.new('RGB',(W*8,H*4),'white')
  row={0:1,1:0,2:2,3:3};col=[7,6,5,2,1,4,0,3]
  for su in range(4):
    for r in range(8):s.paste(im.crop((round(col[r]*cw),round(row[su]*ch),round(col[r]*cw)+W,round(row[su]*ch)+H)),(r*W,su*H))
  s.save('deck-de.webp',quality=86,method=6);print('de',H/W)
  p=await b.new_page(viewport={'width':150,'height':300},device_scale_factor=W/150);out=[]
  for f in SU:
    for r in RK:
      svg=sk[f+r];extra=''
      if r in LET:
        c='#f44336' if f in'♦♥' else '#000';g=f'<rect x="5" y="9" width="15" height="25.500" fill="#fff"/><path transform="translate(7.300 13)" d="{LET[r]}" fill="none" stroke="{c}" stroke-width="2"/>'
        extra=f'<svg style="position:absolute;left:0;top:0" width="150" height="HH" viewBox="0 0 150 HH"><g>{g}</g><g transform="rotate(180 75 MID)">{g}</g></svg>'
      await p.set_content(f'<body style="margin:0;background:#fff"><div id=a style="position:relative;width:150px">{svg}</div><style>#a>svg:first-child{{width:150px;height:auto;display:block}}</style>')
      h=await p.evaluate("a.getBoundingClientRect().height")
      if extra:await p.evaluate("x=>a.insertAdjacentHTML('beforeend',x)",extra.replace('HH',str(h)).replace('MID',str(h/2)))
      out.append(Image.open(io.BytesIO(await p.screenshot(clip={'x':0,'y':0,'width':150,'height':h}))).convert('RGB').resize((W,round(h*W/150))))
  H=out[0].height;print('fr',H/W,{o.size for o in out});s=Image.new('RGB',(W*8,H*4));k=W/150
  def rec(im,f):
    px=im.load()
    for y in range(im.height):
      for x in range(im.width):
        r,g,bl=px[x,y]
        if f=='♠':a=1-min(r,g,bl)/255;t=(8,120,59) if abs(r-g)<30 and abs(g-bl)<30 else None
        else:a=1-(g+bl)/2/255;a=min(1,a/.77);t=(230,112,0) if r>200 else None
        if t:px[x,y]=tuple(round(255*(1-a)+c*a) for c in t)
    return im
  s4=Image.new('RGB',s.size)
  for i,o in enumerate(out):
    f,r=SU[i//8],RK[i%8];s.paste(o,(i%8*W,i//8*H));o=o.copy()
    if f in'♠♦':
      if r in'JQK':
        for box in((3,8,20,56),(24,17,54,57)):
          bx=[round(v*k) for v in box]
          for B in(bx,[W-bx[2],H-bx[3],W-bx[0],H-bx[1]]):o.paste(rec(o.crop(B),f),B[:2])
      else:o=rec(o,f)
    s4.paste(o,(i%8*W,i//8*H))
  s.save('deck-fr2.webp',quality=86,method=6);s4.save('deck-fr4.webp',quality=86,method=6)
  ic=Image.new('RGBA',(256,64));p=await b.new_page(viewport={'width':64,'height':64})
  for i,n in enumerate(['bell','heart','leaf','acorn']):
    await p.set_content(f'<body style="margin:0;background:transparent">'+open(I+n+'.svg').read().split('?>')[-1]);
    r=await p.evaluate("()=>{const s=document.querySelector('svg'),b=s.getBBox();s.setAttribute('viewBox',[b.x,b.y,b.width,b.height].join(' '));s.setAttribute('width',64);s.setAttribute('height',64);s.style.display='block'}")
    ic.paste(Image.open(io.BytesIO(await p.screenshot(omit_background=True))),(i*64,0))
  ic.save('suits-de.webp',lossless=True);await b.close()
  v=Image.new('RGB',(s.width,s4.height*2+70),'#6b1424');v.paste(s4,(0,0));de=Image.open('deck-de.webp').convert('RGB');v.paste(de,(0,s4.height));v.paste(ic,(0,v.height-66),ic);v.resize((v.width*2//3,v.height*2//3)).save('v.png')
asyncio.run(main())
