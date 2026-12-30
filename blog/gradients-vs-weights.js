// The input arrays hold cross entropies in nats. All changes use the unrounded
// losses for the same seeds, with lower always better.
(() => {
  const {steps, monitor, map, end, choices} = rateStudy;
  const svgNS = "http://www.w3.org/2000/svg";
  const ink = "var(--ink)", teal = "var(--teal)", rust = "var(--rust)", faint = "var(--faint)";
  const avg = list => list.reduce((s, x) => s + x, 0) / list.length;
  const change = (value, baseline) => 100 * Math.expm1(value - baseline);
  const pct = (n, digits = 2) => (n < 0 ? "−" : n > 0 ? "+" : "") + Math.abs(n).toFixed(digits) + "%";
  const stepsLabel = n => n.toLocaleString("en-US");

  function add(parent, name, attrs, value) {
    const item = document.createElementNS(svgNS, name);
    for (const [k, v] of Object.entries(attrs)) item.setAttribute(k, v);
    if (value !== undefined) item.textContent = value;
    parent.append(item);
    return item;
  }

  function label(svg, x, y, value, anchor = "start", fill = faint, weight = 450, size = 13) {
    return add(svg, "text", { x, y, fill, "text-anchor": anchor, "font-weight": weight, "font-size": size }, value);
  }

  function path(svg, d, stroke, width = 1.4, fill = "none") {
    return add(svg, "path", {d, stroke, fill, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round"});
  }

  function rule(svg, x, y, X, Y, zero = false) {
    const el = path(svg, "M" + x + " " + y + "L" + X + " " + Y, ink, zero ? 1.25 : 0.8);
    el.setAttribute("opacity", zero ? 0.58 : 0.19);
    if (!zero) el.setAttribute("stroke-dasharray", "3 4");
  }

  function dot(svg, x, y, color, radius = 4, diamond = false) {
    if (diamond) {
      const r = radius + 0.6;
      return path(svg, "M" + x + " " + (y-r) + "l" + r + " " + r + "l-" + r + " " + r + "l-" + r + " -" + r + "Z", color, 1.3, color);
    }
    return add(svg, "circle", {cx:x, cy:y, r:radius, fill:color, stroke:"var(--paper)", "stroke-width":1});
  }

  function canvas(host, width, height, name) {
    return add(host, "svg", {
      viewBox:"0 0 " + width + " " + height,
      width:"100%", height, role:"img", "aria-label":name, focusable:"false"
    });
  }

  function point(svg, e) {
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }

  // The same reading is available by touch, pointer and keyboard.
  function cursor(svg, caption, count, start, hit, draw) {
    let i = start;
    const select = j => {
      i = Math.min(count - 1, Math.max(0, j));
      svg.setAttribute("aria-valuenow", i + 1);
      svg.setAttribute("aria-valuetext", draw(i));
    };
    svg.setAttribute("role", "slider");
    svg.setAttribute("aria-label", caption);
    svg.setAttribute("aria-valuemin", 1);
    svg.setAttribute("aria-valuemax", count);
    svg.setAttribute("tabindex", 0);
    svg.setAttribute("focusable", "true");
    svg.classList.add("inspect");
    svg.addEventListener("pointermove", e => { if (e.pointerType !== "touch") select(hit(point(svg,e))); });
    svg.addEventListener("pointerdown", e => select(hit(point(svg,e))));
    svg.addEventListener("keydown", e => {
      const move = {ArrowRight:i+1, ArrowLeft:i-1, ArrowDown:i+1, ArrowUp:i-1, Home:0, End:count-1};
      if (!Object.hasOwn(move, e.key)) return;
      e.preventDefault();
      select(move[e.key]);
    });
    select(start);
  }

  function matrices(host, w, mode) {
    const data=map[["weight","grad"][mode]];
    const box=host.closest("figure"), picker=box.querySelector(".block-picker");
    const slider=picker.querySelector("input"), counter=picker.querySelector("output");
    picker.hidden=false;
    const small=w<440, left=small?44:64, right=w-(small?118:176);
    const x=v=>left+v*(right-left)/5;
    const names=["Q","K","V","O","Gate","Up","Down"];
    const step=small?40:44, rows=names.map((_,r)=>73+r*step+(r>=4?56:0));
    const H=rows[6]+25;
    const svg=canvas(host,w,H,"Learning rate multipliers");
    const columns=[w-(small?59:87),w-1], radius=small?3.8:4.5;
    const readouts=[];
    [0,4].forEach(first=>{
      const y=rows[first]-43;
      label(svg,0,y,first?"Feed-forward":"Attention","start",ink,650,small?14:16);
      label(svg,columns[0],y,"Initial","end",teal,630,small?12:14);
      label(svg,columns[1],y,small?"1,500":"Step 1,500","end",rust,630,small?12:14);
      for (let rate=0;rate<=5;rate++){
        label(svg,x(rate),y+23,rate+"×","middle",faint,450,12);
        rule(svg,x(rate),y+29,x(rate),rows[first?6:3]+12);
      }
    });
    names.forEach((name,i)=>{
      const y=rows[i];
      label(svg,0,y+4,name,"start",ink,550,small?13:14);
      const bars=[teal,rust].map((color,j)=>{
        const Y=y+(j?5:-5);
        const bar=add(svg,"line",{x1:left,y1:Y,y2:Y,stroke:color,"stroke-width":4.5,"stroke-linecap":"round","stroke-opacity":.75});
        const mark=dot(svg,0,0,color,radius,!!j);
        const number=label(svg,columns[j],y+5,"","end",color,620,small?13:15);
        return {Y,bar,mark,number};
      });
      readouts.push(bars);
    });
    const update=()=>{
      const b=Number(slider.value)-1;
      counter.value=String(b+1);
      const spoken=["Block "+(b+1)+", at the start and step 1,500"];
      readouts.forEach((bars,i)=>{
        const row=[names[i]];
        bars.forEach(({Y,bar,mark,number},j)=>{
          const value=data[j][i][b], X=x(value);
          bar.setAttribute("x2",X);
          mark.setAttribute("transform","translate("+X+" "+Y+")");
          number.textContent=value.toFixed(2)+"×";
          row.push(number.textContent);
        });
        spoken.push(row.join(" "));
      });
      slider.setAttribute("aria-valuetext","Block "+(b+1)+" of 45");
      svg.setAttribute("aria-label",spoken.join(". "));
    };
    slider.oninput=update;
    update();
  }

  function tapes(host,w) {
    const stacked=w<570, width=stacked?w:(w-24)/2;
    const dx=(width-8)/16, dy=Math.min(20,dx*1.05);
    const H=8*dy+102, svg=canvas(host,w,51+H*(stacked?2:1),"Qwen choices. Imitation switches between two actions. After training on costs all 128 choices favour the feed-forward output.");
    function symbol(x,y,feed,size=4.5) {
      if(feed) {
        add(svg,"circle",{cx:x,cy:y,r:size,fill:teal});
      } else {
        const a=size*.8;
        path(svg,"M"+(x-a)+" "+(y-a)+"l"+2*a+" "+2*a+"M"+(x+a)+" "+(y-a)+"l"+(-2*a)+" "+2*a,rust,1.95);
      }
    }
    symbol(6,13,true); label(svg,17,17,"All feed-forward","start",teal,570,13);
    const sx=w<360?137:170;
    symbol(sx,13,false); label(svg,sx+11,17,"Toward output","start",rust,570,13);
    ["imitate","qwen"].forEach((m,k)=>{
      const startX=stacked?0:k*(width+24), startY=51+(stacked?k*H:0);
      label(svg,startX,startY,k?"After training on costs":"After imitation","start",ink,640,15);
      choices[m].forEach((row,i)=>{
        const y=startY+30+i*dy+(i>=4?30:0);
        if(i===0||i===4) label(svg,startX,y-5,i?"45 blocks":"10 blocks","start",faint,500,12);
        [...row].forEach((value,j)=>symbol(startX+4+(j+.5)*dx,y+dy*.52,value==="f",Math.min(5,dx*.28)));
      });
      const t=startY+8*dy+77;
      label(svg,startX,t,"First choice","start",faint,400,12);
      label(svg,startX+width-4,t,"Last","end",faint,400,12);
      path(svg,"M"+(startX+78)+" "+(t-4)+"h"+(width-119)+"l-5 -3m5 3l-5 3",faint,1);
    });
  }

  // Plot the four paired observations. SD is taken across the seeds after
  // conversion to percentages. The diamond uses the mean loss difference.
  function paired(host, w, mode) {
    const d=[10,45][mode];
    const names=[
      ["One rate, relative steps","rtuned","tuned5"],
      ["Weight spectra","weight","tuned5"],
      ["Average of weight rates","wmean","tuned5"],
      ["Gradient spectra","grad","tuned5"],
      ["3× with plain AdamW","h3","tuned5"],
      ["3× with relative steps","r3","tuned5"]
    ];
    const cases=names.filter(([,a,b])=>[10,45].every(depth=>end[depth][a] && end[depth][b]));
    if (!cases.length) return;
    function score(depth,[title,a,b]) {
      const A=end[depth][a], B=end[depth][b], pairs=A.map((v,i)=>change(v,B[i]));
      const arithmetic=avg(pairs), sd=Math.sqrt(pairs.reduce((s,v)=>s+(v-arithmetic)**2,0)/(pairs.length-1));
      return {title, mean:change(avg(A),avg(B)), sd, pairs,A,B};
    }
    const rows=cases.map(c=>score(d,c));
    const all=[10,45].flatMap(depth=>cases.flatMap(c=>score(depth,c).pairs));
    const small=w<495, left=23, right=w-23, first=small?91:76, gap=small?91:76;
    const last=first+gap*(rows.length-1), axis=last+35;
    const lo=Math.min(-1,Math.floor(Math.min(...all)-.04)), hi=Math.max(1,Math.ceil(Math.max(...all)+.04));
    const tick=(hi-lo)*43>right-left ? 2 : 1;
    const x=v=>left+(v-lo)/(hi-lo)*(right-left);
    const svg=canvas(host,w,axis+69,"Paired changes in final perplexity");
    const points=[];
    dot(svg,6,11,teal,4.5);
    label(svg,16,16,"Seed","start",teal,610,13);
    dot(svg,77,11,rust,4.5,true);
    label(svg,89,16,"Overall","start",rust,610,13);
    label(svg,w-2,16,"← Lower is better","end",faint,510,small?12:13);
    rows.forEach(({title,mean,sd,pairs,A,B},i)=>{
      const y=first+i*gap;
      label(svg,0,y-(small?51:27),title,"start",ink,600,small?14:15);
      const stats=pct(mean)+"    SD "+sd.toFixed(2)+" pp";
      label(svg,small?0:w-1,y-27,stats,small?"start":"end",rust,600,small?13:14);
      for(let t=lo;t<=hi;t++) {
        if (t%tick && t!==lo && t!==hi) continue;
        if (tick===2 && t%tick && ((t===hi&&hi-1===0)||(t===lo&&lo+1===0))) continue;
        rule(svg,x(t),y-13,x(t),y+13,t===0);
        if (!i) label(svg,x(t),axis,pct(t,0),"middle",faint,t===0?640:480,12);
      }
      rule(svg,left,y,right,y);
      pairs.forEach((v,j)=>{
        const X=x(v),Y=y+[-10,-5,5,10][j];
        dot(svg,X,Y,teal,4.3);
        points.push({title,x:X,y:Y,delta:v,base:Math.exp(B[j]),target:Math.exp(A[j]),seed:j+1});
      });
      dot(svg,x(mean),y,rust,5,true);
    });
    const ring=add(svg,"circle",{cx:0,cy:0,r:7.3,fill:"none",stroke:teal,"stroke-width":1.5});
    const title=label(svg,0,axis+31,"","start",ink,610,small?13:14);
    const scoreText=label(svg,0,axis+53,"","start",ink,500,small?13:14);
    const closest=p=>points.reduce((best,s,i)=>{
      const dist=q=>Math.hypot(p.x-q.x,p.y-q.y);
      return dist(s)<dist(points[best])?i:best;
    },0);
    cursor(svg,"Percentage change in perplexity. Move through the four seeds for each method.",
      points.length,0,closest,i=>{
        const p=points[i];
        ring.setAttribute("cx",p.x);
        ring.setAttribute("cy",p.y);
        title.textContent=p.title+" · seed "+p.seed;
        scoreText.textContent=p.base.toFixed(2)+" → "+p.target.toFixed(2)+"     "+pct(p.delta);
        const row=rows[Math.floor(i/4)];
        return d+" blocks. "+title.textContent+". Baseline "+p.base.toFixed(2)+", result "+
          p.target.toFixed(2)+", change "+pct(p.delta)+". Overall "+pct(row.mean)+
          ", sample SD "+row.sd.toFixed(2)+" percentage points.";
      });
  }

  function timeline(host,w,mode) {
    const start=mode===1?780:1, finish=mode===0?780:7800;
    const data=steps.map((t,i)=>({t,i})).filter(p=>p.t>=start && p.t<=finish);
    const small=w<440, late=mode===1, top=94, bottom=small?298:334;
    const left=small?43:47, right=w-8;
    const lo=late?-5:-8, hi=late?0:16;
    const x=t=>left+(t-start)*(right-left)/(finish-start);
    const y=v=>bottom-(v-lo)*(bottom-top)/(hi-lo);
    const svg=canvas(host,w,bottom+51,"Monitoring perplexity by step");
    const series=[10,45].map(depth=>data.map(({i})=>change(monitor[depth].r3[i],monitor[depth].h3[i])));
    const stepLabel=label(svg,0,17,"","start",ink,640,15);
    label(svg,w-1,17,"Lower is better ↓","end",faint,510,13);
    const readouts=[teal,rust].map((color,i)=>{
      const Y=43+23*i;
      dot(svg,6,Y-4,color,4.4,!!i);
      label(svg,18,Y,[10,45][i]+" blocks","start",color,610,14);
      return label(svg,w-1,Y,"","end",color,640,14);
    });
    for(const v of late?[0,-1,-2,-3,-4,-5]:[16,12,8,4,0,-4,-8]) {
      rule(svg,left,y(v),right,y(v),v===0);
      label(svg,left-6,y(v)+4,pct(v,0),"end",v?faint:ink,v?450:640,12);
    }
    for (const t of mode===0?[1,200,400,600,780]:mode===1?[780,2500,4000,6000,7800]:[1,2000,4000,6000,7800]) {
      label(svg,x(t),bottom+19,stepsLabel(t),t===finish?"end":t===start?"start":"middle",faint,440,12);
    }
    label(svg,(left+right)/2,bottom+42,"Training step","middle",faint,520,13);
    series.forEach((vals,k)=>{
      const line=vals.map((delta,i)=>(i?"L":"M")+x(data[i].t)+" "+y(delta)).join(" ");
      const stroke=path(svg,line,[teal,rust][k],2.25);
      if (k) stroke.setAttribute("stroke-dasharray","7 4");
      vals.forEach((delta,i)=>dot(svg,x(data[i].t),y(delta),[teal,rust][k],mode===0?3.2:1.9,!!k));
    });
    const guide=add(svg,"line",{y1:top,y2:bottom,stroke:ink,"stroke-opacity":.52,"stroke-dasharray":"2 3"});
    const markers=[dot(svg,0,0,teal,5.2),dot(svg,0,0,rust,4.3,true)];
    const nearest=p=>data.reduce((best,v,i)=>Math.abs(p.x-x(v.t))<Math.abs(p.x-x(data[best].t))?i:best,0);
    cursor(svg,"Monitoring perplexity with equal relative steps compared with ordinary AdamW at the same rates.",
      data.length,data.findIndex(({t})=>t===(mode===0?200:7800)),nearest,i=>{
        const X=x(data[i].t);
        guide.setAttribute("x1",X);
        guide.setAttribute("x2",X);
        stepLabel.textContent="Step "+stepsLabel(data[i].t);
        markers.forEach((marker,k)=>{
          marker.setAttribute("transform","translate("+X+" "+y(series[k][i])+")");
          readouts[k].textContent=pct(series[k][i]);
        });
        return stepLabel.textContent+". 10 blocks "+readouts[0].textContent+", 45 blocks "+readouts[1].textContent;
      });
  }

  function figure(id,draw,start=0) {
    const box=document.getElementById(id);
    const host=box.querySelector(".plot");
    const controls=box.querySelector(".chart-switch");
    let selection=start, width=0;
    function paint() {
      width=host.clientWidth;
      if (!width) return;
      host.replaceChildren();
      draw(host,width,selection);
      if (controls) Array.from(controls.children).forEach((btn,i)=>btn.setAttribute("aria-pressed",String(i===selection)));
    }
    if (controls) {
      controls.hidden=false;
      Array.from(controls.children).forEach((btn,i)=>{
        btn.addEventListener("click",()=>{selection=i;paint();});
      });
    }
    paint();
    new ResizeObserver(()=>{ if(host.clientWidth!==width)paint(); }).observe(host);
  }
  figure("fingerprint",matrices);
  figure("tapes",tapes);
  figure("race",timeline);
  figure("finish",paired,1);
})();
