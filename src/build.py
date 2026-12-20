import base64,re,os,shutil,json
from PIL import Image, ImageDraw
D='/home/user/koncert-app/'
src=open(D+'src.html').read()
i_style_end=src.index('</style>'); i_script=src.index('<script>'); i_script_end=src.rindex('</script>')+len('</script>')
head=src[:i_style_end]+open(D+'add2.css').read()+src[i_style_end:i_script]
tail=src[i_script_end:]
logo=base64.b64encode(open('/tmp/brand/LOGO_M.png','rb').read()).decode()
app=open(D+'app2.js').read().replace('__LOGO__',logo)
# artifact build
open(D+'index.html','w').write(head+'<script>'+app+'</script>'+tail)
# web build
W='/home/user/koncert-web/'; os.makedirs(W,exist_ok=True)
cfg={'url':'https://kdwshhpjedwxwysnlbkk.supabase.co','key':'sb_publishable_5_Gm7G_YdO3P0R8X1kj1Ww_-qwzdFL2'}
wh=head.replace('<meta name="claude:search"','<meta name="theme-color" content="#941A80"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Scénáře"><meta name="robots" content="noindex"><meta name="x-old"',1)
web=wh+'<script src="supabase.js"></script><script>window.__SB_CFG__='+json.dumps(cfg)+';</script><script>'+app+'</script><script>if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").then(r=>r.update()).catch(()=>{});</script>'+tail
open(W+'index.html','w').write(web)
shutil.copy('/tmp/dl/sb/package/dist/umd/supabase.js',W+'supabase.js')
open(W+'manifest.webmanifest','w').write(json.dumps({"name":"Koncertní scénáře – Studio LARS","short_name":"Scénáře","start_url":"./#home","scope":"./","display":"standalone","background_color":"#941A80","theme_color":"#941A80","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"any maskable"}]},ensure_ascii=False))
lp=Image.open('/tmp/brand/LOGO_P.png').convert('RGBA')
for n in (192,512):
    im=Image.new('RGBA',(n,n),'#941A80'); l=lp.copy(); l.thumbnail((int(n*.7),int(n*.7)),Image.LANCZOS)
    im.alpha_composite(l,((n-l.width)//2,(n-l.height)//2)); im.convert('RGB').save(W+f'icon-{n}.png')
open(W+'.nojekyll','w').write('')
print('built', len(web))
