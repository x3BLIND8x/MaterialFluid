/** Step-aligned marks with at least 24px between neighbors at the current size. */
export function sliderTickValues(min:number,max:number,step:number,length:number):number[] {
 if(![min,max,step,length].every(Number.isFinite)||max<=min||step<=0||length<48)return [];
 const capacity=Math.min(100,Math.floor(length/24));
 const required=Math.max(1,Math.ceil(((max-min)/step)/capacity));
 const magnitude=10**Math.floor(Math.log10(required));
 const stride=([1,2,5,10].find(value=>value*magnitude>=required)??10)*magnitude;
 const result:number[]=[];
 for(let index=stride;index*step<max-min;index+=stride)result.push(Number((min+index*step).toPrecision(14)));
 return result;
}
