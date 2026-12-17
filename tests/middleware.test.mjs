import mw from '../middleware.js';
const UA_CHROME='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const cases=[
 ['navegador PT',{'accept-language':'pt-BR,pt;q=0.9,en;q=0.8'},'/pt/'],
 ['navegador FR',{'accept-language':'fr-FR,fr;q=0.9'},'/fr/'],
 ['navegador EN',{'accept-language':'en-US,en;q=0.9'},'/en/'],
 ['navegador ES + IP Brasil',{'accept-language':'es-ES,es;q=0.9','x-vercel-ip-country':'BR'},'/pt/'],
 ['navegador DE + IP França',{'accept-language':'de-DE,de;q=0.9','x-vercel-ip-country':'FR'},'/fr/'],
 ['navegador DE com EN secundário + IP França',{'accept-language':'de-DE,de;q=0.9,en;q=0.5','x-vercel-ip-country':'FR'},'/en/'],
 ['navegador ES + IP Alemanha',{'accept-language':'es-ES','x-vercel-ip-country':'DE'},'/en/'],
 ['navegador ES sem país (local)',{'accept-language':'es-ES'},'/en/'],
 ['ordem por q-value',{'accept-language':'en;q=0.4,fr;q=0.9'},'/fr/'],
 ['q=0 ignorado',{'accept-language':'pt;q=0,fr;q=0.5'},'/fr/'],
 ['cookie manual vence navegador e país',{'cookie':'a=1; kdc-lang=fr','accept-language':'pt-BR','x-vercel-ip-country':'BR'},'/fr/'],
 ['cookie inválido ignorado',{'cookie':'kdc-lang=de','accept-language':'pt-BR'},'/pt/'],
 ['sem cabeçalho nenhum',{},'/en/'],
 ['query preservada',{'accept-language':'fr'},'/fr/?utm=ig','/?utm=ig'],
 ['Googlebot não redireciona',{'user-agent':'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)','accept-language':'pt-BR'},null],
 ['Bingbot não redireciona',{'user-agent':'Mozilla/5.0 (compatible; bingbot/2.0)'},null],
 ['WhatsApp preview não redireciona',{'user-agent':'WhatsApp/2.23.20.0'},null],
 ['caminho /pt/ não é tocado',{'accept-language':'fr'},null,'/pt/'],
];
let fail=0;
for(const [name,h,want,path='/'] of cases){
 const headers=new Headers(h); if(!headers.has('user-agent'))headers.set('user-agent',UA_CHROME);
 const res=mw(new Request('https://www.kdcmonde.com'+path,{headers}));
 const got=res?new URL(res.headers.get('location')).pathname+new URL(res.headers.get('location')).search:null;
 const ok=got===want && (!res||(res.status===307&&res.headers.get('cache-control').includes('no-store')));
 if(!ok)fail++;
 console.log(ok?'OK  ':'FAIL',name.padEnd(45),'→',got);
}
process.exit(fail?1:0);
