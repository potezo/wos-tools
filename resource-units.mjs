// Decimal parsing stays exact, including fractional M/B values.
export function parseResource(value){
 const text=String(value).normalize('NFKC').trim().replaceAll(',','');
 const match=/^(\d+)(?:\.(\d+))?\s*([KMB])?$/i.exec(text);
 if(!match)throw Error('資材は24.75B・2.81M・整数の形式で入力してください');
 const decimals=match[2]||'', power={K:3,M:6,B:9}[match[3]?.toUpperCase()]||0;
 const numerator=BigInt(match[1]+decimals)*10n**BigInt(power), divisor=10n**BigInt(decimals.length);
 if(numerator%divisor)throw Error('資材は1個単位で入力してください');
 const result=Number(numerator/divisor);
 if(!Number.isSafeInteger(result))throw Error('資材の値が大きすぎます');
 return result;
}
export function formatResource(value){
 const power=value>=1e9?9:value>=1e6?6:value>=1e3?3:0;
 if(!power)return String(value);
 const digits=String(value).padStart(power+1,'0'), fraction=digits.slice(-power).replace(/0+$/,'');
 return digits.slice(0,-power)+(fraction?'.'+fraction:'')+({3:'K',6:'M',9:'B'}[power]);
}
