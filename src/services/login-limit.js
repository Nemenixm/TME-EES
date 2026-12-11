export function makeLoginLimiter({limit=12, windowMs=5*60*1000, clock=Date.now}={}) {
  const buckets=new Map();
  return function reserve(key) {
    const now=clock();
    for (const [k,v] of buckets) if(v.until<=now) buckets.delete(k);
    let b=buckets.get(key);
    if(!b){b={count:0,until:now+windowMs};buckets.set(key,b);}
    if(b.count>=limit) return {retryAfter:Math.max(1,Math.ceil((b.until-now)/1000))};
    b.count++;
    let refunded=false;
    return {success(){if(!refunded){refunded=true;b.count=Math.max(0,b.count-1);}}};
  };
}
