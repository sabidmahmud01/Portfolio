// A trefoil is a single loop that crosses itself three times.
// We thread a tube around that path, then let WebGL light its surface.
(() => {
  const canvas = document.querySelector('#knot');
  const controls = document.querySelector('.controls');
  const motion = document.querySelector('#motion');
  const swatches = document.querySelectorAll('.finishes button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, PI} = Math;
  const tau = 2 * PI;

  // Vector helpers. A vector is just [x, y, z].
  const subtract = (a,b) => a.map((v,i) => v-b[i]);
  const add = (a,b) => a.map((v,i) => v+b[i]);
  const scale = (a,k) => a.map(v => v*k);
  const unit = a => scale(a, 1/Math.hypot(...a));
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = ([x,y,z],[a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
  const path = t => [sin(t)+2*sin(2*t), cos(t)-2*cos(2*t), -1.18*sin(3*t)];

  function buildKnot() {
    const rings = 320, sides = 112;
    const vertices = [], triangles = [], points = [];
    const centers = Array.from({length:40}, (_,i) => path(tau*i/40));
    // Sweep a slightly oval, twisting cross section along the curve.
    for (let i=0; i<rings; i++) {
      const t = tau*i/rings;
      const center = path(t);
      const tangent = unit(subtract(path(t+.001), path(t-.001)));
      const across = unit(cross(tangent, [0,0,1]));
      const up = cross(tangent, across);
      const twist = t*2 + .45*sin(3*t);
      const axis = add(scale(across,cos(twist)),scale(up,sin(twist)));
      const other = cross(tangent,axis);
      for (let j=0; j<sides; j++) {
        const u = tau*j/sides;
        const radius = .93 + .064*cos(3*u+t*3) + .045*sin(3*t+1);
        points.push(add(center, add(scale(axis,radius*cos(u)), scale(other,.83*radius*sin(u)))));
      }
    }

    // Neighboring points give us the surface normal, which controls reflections.
    const index = (i,j) => ((i+rings)%rings)*sides + (j+sides)%sides;
    for (let i=0; i<rings; i++) {
      for (let j=0; j<sides; j++) {
        const a=index(i,j), b=index(i+1,j), c=index(i,j+1), d=index(i+1,j+1);
        triangles.push(a,c,b,b,c,d);
        const p = points[a];
        const along = subtract(points[b], points[index(i-1,j)]);
        const around = subtract(points[c], points[index(i,j-1)]);
        const normal = unit(cross(around,along));
        // Darken crevices facing another loop. Compute this just once.
        let occlusion = 0;
        for (const center of centers) {
          const delta = subtract(center,p);
          const distance2 = dot(delta,delta);
          occlusion += Math.max(0,dot(normal,delta)) / (distance2*distance2);
        }
        vertices.push(...p, ...normal, 1/(1+.63*occlusion), cos(tau*j/sides),sin(tau*j/sides));
      }
    }
    return {vertices:new Float32Array(vertices), triangles:new Uint16Array(triangles)};
  }

  // The vertex shader rotates every point and projects it onto the canvas.
  const vertex = `
    attribute vec3 position, normal, details;
    uniform vec3 angles;
    varying vec3 n, point, info;
    mat2 turn(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
    vec3 rotate(vec3 v){
      v.xz=turn(angles.y)*v.xz;
      v.yz=turn(angles.x)*v.yz;
      v.xy=turn(angles.z)*v.xy;
      return v;
    }
    void main(){
      point=rotate(position);
      n=rotate(normal);
      info=details;
      float depth=1.-point.z*.034;
      gl_Position=vec4(point.xy/4.29, -point.z*.12, depth);
    }`;

  // Each pixel reflects a virtual photo studio. Broad lights create the satin
  // tones, while narrow strips give the chrome its sharp moving highlights.
  const fragment = `
    precision highp float;
    varying vec3 n, point, info;
    uniform float finish;
    float strip(float x,float width){return exp(-abs(x)/width);}
    void main(){
      vec3 eye=normalize(vec3(0.,0.,29.4)-point);
      vec3 N=normalize(n);
      float edge=1.-abs(dot(N,eye));
      vec3 R=reflect(-eye,N);
      float a=R.y+.29*R.x+.16*sin(4.*R.z+point.x*.4);
      float b=R.x-.32*R.z+.15*point.y;
      float wave=sin(4.*R.x+point.y+1.7*R.z);
      vec3 ink=vec3(.068,.042,.138);
      vec3 lilac=mix(vec3(.40,.25,.94),vec3(.89,.73,1.),.5+.5*wave);
      vec3 ice=mix(vec3(.26,.44,.98),vec3(.73,.94,1.),.5+.5*R.y);
      vec3 color=ink + lilac*(.18+.29*R.z+.15*wave);
      color+=lilac*strip(a+.43,.24)*1.14;
      color+=ice*strip(b+.78,.18)*.81;
      color+=vec3(.89,.74,1.)*smoothstep(.07,.72,a)*(.48+.26*R.z);
      color+=vec3(.86,.74,.98)*strip(a-.56,.12);
      color+=vec3(.98,.92,1.)*strip(a-.39,.026);
      color+=vec3(.98,.86,.86)*strip(b-.78,.064)*.86;
      color+=vec3(1.,.91,.75)*strip(a+.72,.042)*.76;
      color+=ice*strip(a+.12,.022)*.6;
      color+=lilac*strip(b-.37,.2)*.45;
      color+=vec3(.9,.84,1.)*pow(edge,3.)*.85;
      color*=.12+.94*info.x;
      // Compress the bright studio reflections so the grooves stay visible.
      color=max(color,vec3(0.));
      color=pow(color,vec3(1.22));
      color=color/pow(1.+pow(color,vec3(4.)),vec3(.25));
      // Fine longitudinal grooves wrap around even when the knot turns.
      float groove=atan(info.z,info.y)*116.;
      color*=.955+.045*cos(groove);
      color+=.049*pow(max(0.,sin(groove)),6.)*info.x;
      float silver=dot(color,vec3(.27,.53,.2));
      vec3 metal=vec3(.95,.98,1.06)*silver;
      vec3 sunset=vec3(color.b, silver*.84, .52*color.r+.28*color.b);
      color=mix(color,metal,min(1.,finish));
      color=mix(color,sunset,max(0.,finish-1.));
      gl_FragColor=vec4(color,1.);
    }`;

  const gl = canvas.getContext('webgl', {antialias:true,alpha:true});
  if (!gl) {
    canvas.removeAttribute('tabindex');
    canvas.setAttribute('aria-label','Iridescent knot');
    canvas.classList.add('poster');
    return;
  }
  const program = gl.createProgram();
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  compile(gl.VERTEX_SHADER,vertex);
  compile(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const {vertices,triangles} = buildKnot();
  function buffer(target, data) {
    gl.bindBuffer(target,gl.createBuffer());
    gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  buffer(gl.ARRAY_BUFFER,vertices);
  buffer(gl.ELEMENT_ARRAY_BUFFER,triangles);
  ['position','normal','details'].forEach((name,i) => {
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,12*i);
  });
  const angles=gl.getUniformLocation(program,'angles');
  const finish=gl.getUniformLocation(program,'finish');

  // Pointer events update target angles. The render loop eases toward them.
  let x=0, y=0, targetX=0, targetY=0, drag=null;
  let time=0, last=0, frame=0, visible=true, paused=reduced.matches, material=0, targetMaterial=0;
  function requestFrame() {
    if (!frame && visible && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function draw(now) {
    frame=0;
    const delta=Math.min((now-last)/1000,.05);
    last=now;
    if (!paused && !drag) time+=delta;
    const ease=1-Math.exp(-delta*12);
    x+=(targetX-x)*ease;
    y+=(targetY-y)*ease;
    material+=(targetMaterial-material)*ease;
    gl.uniform3f(angles, x-.28+.18*sin(time*.55), y+.28+.34*sin(time*.36), -.37+.16*sin(time*.43));
    gl.uniform1f(finish,material);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
    if ((!paused && !drag) || Math.abs(targetX-x)+Math.abs(targetY-y)+Math.abs(targetMaterial-material)>.001) requestFrame();
  }
  new ResizeObserver(() => {
    const size=Math.min(1500, Math.round(canvas.clientWidth*devicePixelRatio));
    canvas.width=canvas.height=size;
    gl.viewport(0,0,size,size);
    requestFrame();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible=entry.isIntersecting;
    requestFrame();
  }).observe(canvas);
  document.addEventListener('visibilitychange',requestFrame);

  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY};
  };
  canvas.onpointermove = e => {
    if (!drag || !e.isPrimary) return;
    targetY-=(e.clientX-drag.x)*.009;
    targetX+=(e.clientY-drag.y)*.009;
    drag={x:e.clientX,y:e.clientY};
    requestFrame();
  };
  canvas.onlostpointercapture = () => {drag=null; requestFrame();};
  canvas.onkeydown = e => {
    switch (e.key) {
      case 'ArrowUp': targetX-=.25; break;
      case 'ArrowDown': targetX+=.25; break;
      case 'ArrowLeft': targetY+=.25; break;
      case 'ArrowRight': targetY-=.25; break;
      case 'Home': targetX=targetY=time=0; break;
      default: return;
    }
    e.preventDefault();
    requestFrame();
  };
  swatches.forEach((button,i) => button.onclick = () => {
    swatches.forEach(s => s.setAttribute('aria-pressed', String(button===s)));
    targetMaterial=i;
    requestFrame();
  });
  function setPaused(value) {
    paused=value;
    motion.classList.toggle('paused',paused);
    document.body.classList.toggle('still',paused);
    motion.setAttribute('aria-label',paused ? 'Play animation' : 'Pause animation');
    requestFrame();
  }
  motion.onclick=() => setPaused(!paused);
  reduced.onchange=() => setPaused(reduced.matches);
  setPaused(paused);
  controls.hidden=false;
})();
