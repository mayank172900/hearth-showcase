// Hearth's three-layer sculpture. One indexed mesh and a screen-space light pass.
// Geometry is built once. Uniforms drive the camera, layer separation and light.
function makeCore(canvas) {
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
  if (!gl) return null;
  const tau = 2 * Math.PI;
  const {sin,cos,PI} = Math;
  let seed = 7285;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  const data = [], indices = [];
  let layer = 0;

  function vertex(x,y,z,nx,ny,nz,material) {
    const index = data.length / 8;
    data.push(x,y,z,nx,ny,nz,material,layer);
    return index;
  }
  function join(a,b,c,d) { indices.push(a,b,c,a,c,d); }
  // A stack of quarter-circle contours gives real specular highlights at each edge.
  function slab(x,y,z,w,h,d,r,bevel,mat,top=mat,segments=9) {
    const outline = [];
    for(let j=0;j<4;j++) {
      const sx = j===0||j===3 ? 1 : -1, sz = j<2?1:-1;
      for(let i=0;i<=segments;i++) {
        const t = (j+i/segments)*PI/2;
        outline.push([x+sx*(w/2-r),z+sz*(d/2-r),cos(t),sin(t)]);
      }
    }
    let prev;
    function ring(level,rad,tilt,m) {
      const next = outline.map(([a,b,u,v]) => vertex(a+rad*u,level,b+rad*v,
        u*cos(tilt),sin(tilt),v*cos(tilt),m));
      if (prev) for(let i=0;i<prev.length;i++) {
        const j=(i+1)%prev.length;
        join(prev[i],prev[j],next[j],next[i]);
      }
      prev = next;
    }
    function cap(dir,m) {
      prev=null;
      const level=y+dir*h/2, center=vertex(x,level,z,0,dir,0,m);
      ring(level,r-bevel,dir*PI/2,m);
      prev.forEach((n,i)=>indices.push(center,n,prev[(i+1)%prev.length]));
      prev=null;
    }
    cap(-1,mat);
    for(const sign of [-1,1]) {
      const steps=segments>4?5:1;
      for(let i=0;i<=steps;i++) {
        const theta=PI/2*(sign<0?i/steps-1:i/steps);
        ring(y+sign*(h/2-bevel)+bevel*sin(theta),r-bevel+bevel*cos(theta),theta,mat);
      }
    }
    cap(1,top);
  }
  function box(x,y,z,w,h,d,m) {
    const radii=[w*.5,h*.5,d*.5];
    for(let i=0;i<3;i++) for(const sign of [-1,1]) {
      const n=[0,0,0];n[i]=sign;
      const start=data.length/8;
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        const p=[x,y,z],j=(i+1)%3,k=(i+2)%3;
        p[i]+=radii[i]*sign;p[j]+=radii[j]*a;p[k]+=radii[k]*b;
        vertex(...p,...n,m);
      }
      join(start,start+1,start+2,start+3);
    }
  }
  function square(y,width,height,r,b,m,t=m) {
    slab(0,y,0,width,height,width,r,b,m,t,16);
  }
  function edgeRow(y,radius,total,spacing,w,h,d,material) {
    for(let k=0;k<total;k++) {
      const a=(k-(total-1)*.5)*spacing;
      for(const s of [-radius,radius]) {
        box(a,y,s,w,h,d,material);
        box(s,y,a,d,h,w,material);
      }
    }
  }
  // 0 brushed metal, 1 etched lid, 2 nickel, 3 graphite, 4 copper, 5 hot glass,
  // 6 circuit board, 7 luminous fibre, 8 vents, 9 black glass, 10 ceramic.
  layer=1;
  square(.584,3.02,.242,.25,.055,0,1);
  square(.463,2.984,.036,.23,.009,2);
  square(.432,2.964,.038,.223,.009,3);
  square(.408,2.965,.016,.221,.006,4);
  square(.374,2.872,.054,.205,.012,8);
  square(.332,2.855,.032,.207,.009,2);
  square(.294,2.818,.05,.19,.01,3);
  square(.259,2.765,.02,.18,.005,7);
  edgeRow(.375,1.437,72,.033,.009,.049,.01,0);
  edgeRow(.283,1.401,48,.049,.013,.057,.014,4);
  for(let i=0;i<5;i++) box(-1.12+i*.058,.57,1.511,.026,.046,.008,i===0?7:8);
  for(let i=0;i<3;i++) box(1.511,.57,.9+i*.09,.008,.03,.048,2);
  layer=0;
  square(.156,2.54,.11,.148,.025,5);
  square(.102,2.61,.015,.15,.006,7);
  square(.067,2.66,.054,.17,.01,4);
  square(.015,2.69,.04,.185,.009,5,6);
  square(-.03,2.732,.043,.186,.009,9);
  square(-.065,2.65,.018,.165,.006,7);
  square(-.142,2.50,.119,.146,.018,5);
  for(const sign of [-1,1]) {
    edgeRow(sign*.163,1.27,107,.021,.014,.108,.028,9);
    edgeRow(sign*.163,1.293,54,.041,.004,.08,.02,7);
  }
  // A gridded die sits at the centre of an etched board.
  square(.216,2.46,.024,.138,.005,4,6);
  square(.241,1.46,.067,.069,.014,2,6);
  for(let i=0;i<6;i++) for(let j=0;j<6;j++) {
    box((i-2.5)*.221,.284,(j-2.5)*.221,.211,.02,.211,i%3===0?4:9);
  }
  edgeRow(.245,1.013,14,.14,.115,.052,.241,9);
  edgeRow(.238,1.178,54,.039,.016,.025,.044,4);
  layer=-1;
  square(-.291,2.89,.084,.202,.015,3,6);
  square(-.346,2.977,.033,.22,.008,2,6);
  square(-.395,3.02,.057,.24,.014,3,6);
  square(-.432,3.031,.019,.234,.006,4);
  square(-.47,3.039,.05,.235,.012,8);
  square(-.558,3.048,.123,.25,.031,0,6);
  square(-.63,2.961,.027,.224,.008,2);
  square(-.675,2.87,.069,.217,.018,8);
  edgeRow(-.473,1.518,75,.033,.015,.049,.009,2);
  edgeRow(-.376,1.482,47,.052,.024,.035,.034,4);
  edgeRow(-.695,1.408,40,.059,.026,.092,.054,4);
  edgeRow(-.239,1.394,62,.039,.023,.042,.04,4);
  for(let i=0;i<9;i++) {
    const x=(i-4)*.248;
    for(const z of [-1.2,1.2]) {
      box(x,-.23,z,.193,.086,.117,9);
      box(z,-.23,x,.117,.086,.193,9);
    }
  }
  // Vertical energy filaments appear when layers open.
  for(const s of [-1,1]) for(let i=0;i<130;i++) {
    const angle=random()*tau,r=.47+random()*.68;
    const x=cos(angle)*r,z=sin(angle)*r;
    const start=data.length/8, side=random()*.003+.0006;
    for(const [a,k] of [[-1,0],[1,0],[1,1],[-1,1]]) {
      vertex(x+side*a,s*(.18+.1*k),z,0,1,0,11);
      data[data.length-1]=s*k;
    }
    join(start,start+1,start+2,start+3);
  }

  // A high-resolution lithography mask. White is plated, orange is emissive.
  const art=document.createElement('canvas');
  art.width=art.height=2048;
  const pen=art.getContext('2d');
  pen.fillStyle='#000';pen.fillRect(0,0,2048,2048);
  pen.strokeStyle='#404040';pen.lineWidth=2;
  pen.beginPath();pen.roundRect(32,32,1984,1984,148);pen.stroke();
  pen.fillStyle='#fff';
  pen.save();pen.translate(1024,997);pen.scale(36,36);pen.translate(-12,-12);
  pen.fill(new Path2D('M3 21V11a9 9 0 0 1 18 0v10h-4V11a5 5 0 0 0-10 0v10Z'));
  pen.fillStyle='#ff3500';
  pen.fill(new Path2D('M12 11.8C13 15 15.5 16.1 15.5 18a3.5 3.5 0 1 1-7 0c0-2.1 2.5-3.5 3.5-6.2Z'));
  pen.restore();
  pen.fillStyle='#b1b1b1';pen.font='500 36px monospace';
  pen.fillText('H E A R T H   /   0 1',142,1886);
  pen.fillStyle='#8a8a8a';
  for(let i=0;i<56;i++) pen.fillRect(1574+i*5.6,1854,1+random()*4,32);
  for(const x of [135,1913]) for(const y of [135,1913]) {
    pen.strokeStyle='#999';pen.lineWidth=4;pen.beginPath();pen.arc(x,y,16,0,tau);pen.stroke();
    pen.fillStyle='#666';pen.fillRect(x-6,y-1,12,3);
  }
  for(let j=0;j<4;j++){
    pen.save();pen.translate(1024,1024);pen.rotate(j*PI/2);pen.translate(-1024,-1024);
    pen.fillStyle='#686868';
    for(let i=0;i<110;i++) pen.fillRect(264+i*14,46,2,i%10===0?24:9);
    pen.restore();
  }
  const shader=(type,source)=>{
    const item=gl.createShader(type);
    gl.shaderSource(item,'#version 300 es\nprecision highp float;\n'+source);
    gl.compileShader(item);
    if(!gl.getShaderParameter(item,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(item));
    return item;
  };
  function program(vs,fs){
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    return program;
  }
  const main=program(`
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 info;
    uniform vec4 pose;
    uniform vec3 project;
    out vec3 p,n,eye;
    flat out int m;
    out float level;
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    void main(){
      p=position;
      level=info.y;
      m=int(info.x);
      p.y += pose.w*info.y;
      vec3 world=p;
      n=normal;
      mat2 yaw=rot(pose.x),pitch=rot(pose.y),roll=rot(pose.z);
      world.xz=yaw*world.xz; n.xz=yaw*n.xz;
      world.yz=pitch*world.yz; n.yz=pitch*n.yz;
      world.xy=roll*world.xy;n.xy=roll*n.xy;
      eye=vec3(0.,0.,10.5)-world;
      float d=eye.z;
      gl_Position=vec4(world.xy*project.xy*10.5, (d-10.5)*1.65, d);
      gl_Position.y+=project.z*d;
    }
  `,`
    in vec3 p,n,eye;
    flat in int m;
    in float level;
    uniform sampler2D mask;
    uniform float time, focus;
    uniform vec4 pose;
    out vec4 color;
    float hash(vec2 q){vec3 a=fract(q.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float sq(float x){return x*x;}
    float strip(float x,float width){return exp(-sq(x/width));}
    vec3 studio(vec3 r){
      float x=r.x,y=r.y,z=r.z;
      vec3 sky=vec3(.022,.024,.029)+vec3(.15,.166,.2)*smoothstep(-.6,.96,y);
      sky+=vec3(1.,.94,.87)*pow(max(0.,dot(r,normalize(vec3(-.78,.56,-.74)))),11.)*1.48;
      sky+=vec3(.79,.88,1.)*strip(y-.68*x+.08,.064)*smoothstep(-.6,.4,-z)*1.2;
      sky+=vec3(1.,.97,.95)*strip(x+.65*z+.36*y,.065)*smoothstep(.1,.6,y)*1.45;
      sky+=vec3(.81,.9,1.)*strip(y-.45*z-.13,.12)*smoothstep(.25,.7,x)*1.45;
      sky+=vec3(1.,.74,.53)*strip(x+.83,.025)*smoothstep(-.8,.2,z)*1.5;
      sky+=vec3(.8,.84,.99)*strip(y-.14,.035)*smoothstep(.1,.7,z)*1.55;
      sky+=vec3(.79,.88,1.)*strip(x-.37*y-.82,.025)*1.3;
      sky+=vec3(.46,.5,.58)*strip(x-.1,.16)*smoothstep(.3,1.,z);
      return sky;
    }
    float traces(vec2 uv){
      vec2 a=abs(uv);
      float v=max(a.x,a.y),u=min(a.x,a.y);
      float line=u+clamp(v-.94,0.,.17)*.65;
      float wires=1.-smoothstep(.15,.28,abs(fract(line*47.)-.5));
      float pad=step(.9,fract(v*9.))*step(.76,fract(u*26.));
      return max(wires*.66,pad);
    }
    void main(){
      vec3 N=normalize(n),V=normalize(eye),R=reflect(-V,N);
      float rim=pow(1.-abs(dot(N,V)),3.2);
      vec3 env=studio(R);
      float x=p.x,z=p.z;
      float grain=hash(gl_FragCoord.xy)-.5;
      float h=abs(p.y),edge=max(abs(x),abs(z));
      float arc=atan(z,x);
      float u=abs(x)>abs(z)?z:x;
      float pass=.5+.5*cos(arc*3.-time*1.65+h*4.);
      float flash=pow(pass,14.);
      float chase=pow(.5+.5*cos(arc*8.+time*1.7),5.);
      vec3 warm=vec3(1.,.215,.032);
      vec3 metal=vec3(.68,.71,.78);
      vec3 col;
      if(m==0||m==2||m==3||m==8||m==9){
        float power=m==0?.62:m==2?1.24:m==3?.19:m==9?.34:.086;
        col=metal*(.024+env*power+rim*.39);
        col+=grain*.036;
        if(m==0)col+=hash(vec2(floor(p.y*1650.),1.))*.028;
        if(m==9)col+=warm*flash*.55;
      }else if(m==1){
        vec2 uv=p.xz/2.91+.5;
        vec3 ink=texture(mask,uv).rgb;
        float lines=hash(vec2(floor((z+x*.014)*670.),.27))-.5;
        float sweep=strip(x+.7*z+1.25+.6*sin(time*.28),.88);
        float light=.03+smoothstep(.4,1.65,-x-.24*z)*.17+sweep*.14;
        col=metal*(vec3(light+grain*.046+lines*.023)+env*.16+rim*.14);
        col*=1.-.34*smoothstep(1.37,1.46,edge);
        float bevel=texture(mask,uv+.002).r-texture(mask,uv-.002).r;
        vec3 plate=vec3(.94,.94,.95)*(.87-.13*x-.08*z+.23*sweep)+.12*env;
        col=mix(col,plate,ink.b*.96);
        col+=vec3(bevel*.21);
        col+=vec3(1.,.255,.037)*max(0.,ink.r-ink.b)*1.2;
        col+=vec3(1.,.12,.0)*.18*exp(-length(vec2(x,z-.28))*10.);
      }else if(m==4){
        col=vec3(1.,.51,.25)*(.064+env*.38+rim*.14)+warm*.064;
      }else if(m==5||m==7){
        float f=m==7?1.:.55+.37*hash(vec2(floor(u*114.),0.));
        col=vec3(1.,.192,.016)*f*(1.14+flash*.78+chase*.16)+vec3(.31,.135,.032)*flash;
      }else if(m==6){
        col=vec3(.036)+env*.22+traces(p.xz)*vec3(.87,.45,.15)*(.32+.67*flash);
        col+=warm*strip(edge-1.09,.33)*.35;
      }else {
        float t=abs(level);
        if(pose.w<.015||t<.1)discard;
        float pulse=pow(.5+.5*cos(10.*t-time*3.+12.*x),4.);
        col=vec3(1.,.35,.03)*(.38+1.2*pulse);
      }
      if(m!=1&&m!=11) {
        float heat=exp(-max(0.,h-.16)*8.)*(.5+pass*.5);
        col+=warm*heat*(.34+.2*env.r);
        col+=warm*exp(-abs(h-.36-pose.w)*9.)*.12;
      }
      if(focus<2.&&abs(level-focus)>.45) col*=.47;
      color=vec4(max(col,vec3(0.)),1.);
    }
  `);

  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  for(let i=0;i<3;i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,32,i*12);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
  function texture(){
    const t=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    return t;
  }
  const mask=texture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const quad=`
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const glow=program(quad,`
    in vec2 uv;
    uniform sampler2D tex;
    uniform vec2 axis;
    uniform bool first;
    out vec4 result;
    void main(){
      vec3 sum=vec3(0.);
      for(int i=-8;i<=8;i++){
        float j=float(i);
        vec3 v=texture(tex,uv+j*axis).rgb;
        if(first) v*=smoothstep(.45,.86,v.r)*smoothstep(.09,.5,v.r-v.b);
        sum+=v*exp(-j*j*.044)*.12;
      }
      result=vec4(sum,1.);
    }`);
  const combine=program(quad,`
    in vec2 uv;
    uniform sampler2D original,small,big;
    out vec4 result;
    void main(){
      vec4 pixel=texture(original,uv);
      vec3 haze=texture(small,uv).rgb*.42+texture(big,uv).rgb*.65;
      result=vec4(pixel.rgb+haze*vec3(1.18,.71,.58),max(pixel.a,haze.r*.37));
    }`);
  function target(scale) {
    const fb=gl.createFramebuffer(), tex=texture();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    return {scale,fb,tex};
  }
  const base=target(1),tight=target(4),wide=target(10),temp=target(4),tempWide=target(10);
  const depth=gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  gl.bindFramebuffer(gl.FRAMEBUFFER,base.fb);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  const loc=(p,k)=>gl.getUniformLocation(p,k);
  const vars=Object.fromEntries(['pose','project','time','focus','mask'].map(k=>[k,loc(main,k)]));
  const first=loc(glow,'first'),axis=loc(glow,'axis');
  gl.useProgram(combine);
  gl.uniform1i(loc(combine,'small'),1);
  gl.uniform1i(loc(combine,'big'),2);
  function bind(unit,t) {
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,t);
  }
  function into(t) {
    gl.bindFramebuffer(gl.FRAMEBUFFER,t?.fb||null);
    gl.viewport(0,0,t?.width||canvas.width,t?.height||canvas.height);
  }
  function blur(src,dst,x,y,isFirst){
    into(dst);
    bind(0,src.tex);
    gl.uniform2f(axis,x/dst.width,y/dst.height);
    gl.uniform1i(first,isFirst);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function resize(){
    const size=canvas.getBoundingClientRect();
    const dpr=Math.min(2,devicePixelRatio*1.58,1900/Math.max(size.width,size.height));
    canvas.width=Math.max(1,Math.round(size.width*dpr));
    canvas.height=Math.max(1,Math.round(size.height*dpr));
    for(const t of [base,tight,wide,temp,tempWide]){
      t.width=Math.max(1,Math.floor(canvas.width/t.scale));t.height=Math.max(1,Math.floor(canvas.height/t.scale));
      bind(0,t.tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,t.width,t.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,canvas.width,canvas.height);
  }
  // Undo the perspective projection and object rotation, then intersect a pointer
  // ray with the three slabs. The nearest layer remains clickable at any yaw.
  let view;
  function hit(event){
    if(!view||!core)return 3;
    const {yaw,pitch,roll,gap,size,lift}=view;
    const rect=canvas.getBoundingClientRect();
    const x=((event.clientX-rect.left)/rect.width-.5)*canvas.width/size;
    const y=(.5+lift*.5-(event.clientY-rect.top)/rect.height)*canvas.height/size;
    function inverse(p){
      function rotate(i,j,a){
        const c=Math.cos(a),s=Math.sin(a);
        [p[i],p[j]]=[c*p[i]+s*p[j],-s*p[i]+c*p[j]];
      }
      rotate(0,1,roll);rotate(1,2,pitch);rotate(0,2,yaw);
      return p;
    }
    const from=inverse([0,0,10.5]),ray=inverse([x,y,-10.5]);
    let distance=Infinity,found=3;
    for(const level of [1,0,-1]){
      const half=level===0?1.32:1.51;
      const centre=level*(gap+.477);
      const span=[half,level===0?.228:.22,half];
      let start=0,end=Infinity;
      for(let j=0;j<3;j++){
        const delta=(j===1?centre:0)-from[j];
        const near=(delta-span[j])/ray[j],far=(delta+span[j])/ray[j];
        start=Math.max(start,Math.min(near,far));
        end=Math.min(end,Math.max(near,far));
      }
      if(start<=end&&start<distance){distance=start;found=level;}
    }
    return found;
  }
  function render({time,yaw,pitch,roll,gap,focus,zoom,lift}){
    into(base);
    gl.useProgram(main);
    gl.bindVertexArray(vao);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(vars.pose,yaw,pitch,roll,gap);
    const size=Math.min(canvas.width/5.08,canvas.height/4.56)*zoom;
    view={yaw,pitch,roll,gap,size,lift};
    gl.uniform3f(vars.project,2*size/canvas.width,2*size/canvas.height,lift);
    gl.uniform1f(vars.time,time);
    gl.uniform1f(vars.focus,focus);
    bind(0,mask);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(glow);
    blur(base,temp,1,0,true);blur(temp,tight,0,1,false);
    blur(tight,tempWide,1.4,0,false);blur(tempWide,wide,0,1.4,false);
    gl.useProgram(combine);
    into(null);
    bind(0,base.tex);bind(1,tight.tex);bind(2,wide.tex);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {resize,render,hit};
}
