// Dibuja la noche con WebGL 1 puro: una luna con sombras, hasta ocho luces, neblina y píxeles nítidos.
// No sabe de reglas. La manera de guardar las mallas viene de Pumzaka, que ya corre en su celular y en Fedora.
import type { Forma } from './forma';
import { lente, por, uno, vista } from './mates';
import { dibujitos, pintar, telas, type Lienzo, type NombreTextura } from './pixeles';
import { ANCHO, type Tablero } from './tablero';

export interface Malla { v: WebGLBuffer; i: WebGLBuffer; n: number }
export const HUESOS = 13;
export interface Figura {
	malla: Malla; huesos: Float32Array; paleta: Float32Array;
	/** Punto para saber si se ve y para ordenar. */
	x: number; z: number; r?: number;
	/** Destello blanco de 0 a 1. */
	golpe?: number;
	/** Color que la tiñe entera, con su fuerza: congelado, al rojo, encantado. */
	tinte?: readonly [number, number, number, number];
	/** Se dibuja a cuadritos: 1 entera, 0 nada. Sirve para planos de obra y para quien se deshace. */
	entera?: number;
	sinSombra?: boolean;
}
export interface Camara { x: number; y: number; z: number; giro: number; alza: number; ladeo: number; fov: number }
export interface Luz { x: number; y: number; z: number; r: number; g: number; b: number; radio: number }
export interface Escena { camara: Camara; t: number; /** 0 noche con luna, 1 amanecer, -1 sin luna. */ alba: number; centro: { x: number; z: number }; figuras: Figura[]; luces: Luz[]; /** Neblina del mapa: 0 es noche clara. */ niebla: number; piso: Quads; chispas: Quads; /** Sangrado de color al caer: 0 normal, 1 gris. */ gris: number }

/** Bolsa de cuadros que se llena en cada vuelta sin crear basura: x y z, u v, r g b a, suma. */
export class Quads {
	d: Float32Array; n = 0;
	constructor(readonly tope: number) { this.d = new Float32Array(tope * 40); }
	pon(x: number, y: number, z: number, u: number, v: number, r: number, g: number, b: number, a: number, suma: number) { const i = this.n++ * 10, d = this.d; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = u; d[i + 4] = v; d[i + 5] = r; d[i + 6] = g; d[i + 7] = b; d[i + 8] = a; d[i + 9] = suma; }
	get lleno() { return this.n + 4 > this.tope * 4; }
}

/** Colores de la noche y del amanecer. */
const CIELO = `
const vec3 LUNA=vec3(.46,.72,1.02),ALBA=vec3(1.5,.86,.56);
uniform float uAlba;uniform vec3 uSol;
float dia(){return max(uAlba,0.);}
float luna(){return 1.+min(uAlba,0.);}
vec3 arriba(){return mix(vec3(.115,.15,.31),vec3(.42,.40,.60),dia())*luna();}
vec3 abajo(){return mix(vec3(.055,.055,.13),vec3(.30,.20,.24),dia())*luna();}
vec3 bruma(){return mix(vec3(.07,.075,.19),vec3(.86,.52,.50),dia())*luna();}
vec3 astro(){return mix(LUNA,ALBA,dia())*luna();}`;
const FIN = `
vec3 tono(vec3 c){c*=.94;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(.4545));float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,1.12);return mix(c,vec3(g*.9,g*.86,g*1.05),uGris);}`;
const COMUN = (n: number, s: boolean) => `precision highp float;
uniform vec3 uOjo;uniform vec4 uL[${n}];uniform vec3 uLc[${n}];uniform float uGris;uniform mat4 uMS;uniform sampler2D uSm;uniform float uPaso,uNie;
${CIELO}${FIN}
float hondo(vec2 u){return dot(texture2D(uSm,u),vec4(1.,1./255.,1./65025.,1./16581375.));}
float sombra(vec3 p,vec3 n){
${s ? `	vec4 q=uMS*vec4(p+n*.05,1.);vec3 s=q.xyz*.5+.5;if(s.x<.01||s.y<.01||s.x>.99||s.y>.99||s.z>1.)return 1.;
	float d=s.z-.0022,r=0.;vec2 f=fract(s.xy/uPaso-.5);
	float a=step(d,hondo(s.xy)),b=step(d,hondo(s.xy+vec2(uPaso,0.))),c=step(d,hondo(s.xy+vec2(0.,uPaso))),e=step(d,hondo(s.xy+uPaso));
	r=mix(mix(a,b,f.x),mix(c,e,f.x),f.y);vec2 o=abs(s.xy-.5)*2.;return mix(r,1.,smoothstep(.82,.98,max(o.x,o.y)));` : '	return 1.;'}
}
vec3 luces(vec3 p,vec3 n){vec3 s=vec3(0.);for(int i=0;i<${n};i++){vec3 d=uL[i].xyz-p;float l=length(d),k=max(0.,1.-l/uL[i].w);s+=uLc[i]*k*k*(.28+.72*max(0.,dot(n,d/max(l,.01))));}return s;}
vec3 sale(vec3 c,vec3 p){
	vec3 d=p-uOjo;float l=length(d),borde=max(abs(p.x),abs(p.z));
	float f=(1.-exp(-l*(mix(.014,.009,dia())+uNie*(.35+.65*exp(-max(p.y,0.)*.3))+.085*(1.-luna()))))*(.75+.2*(1.-luna()))+smoothstep(21.,27.,borde)*.6*exp(-p.y*.22);
	return tono(mix(c,bruma()*(1.+uNie*vec3(16.,22.,14.)*luna()),min(.96,f)));
}`;
const NITIDO = `
vec2 nitido(vec2 q){
#ifdef GL_OES_standard_derivatives
	vec2 z=floor(q+.5);return z+clamp((q-z)/max(fwidth(q),1e-4),-.5,.5);
#else
	return q;
#endif
}`;
const EXT = '#extension GL_OES_standard_derivatives : enable\n';
const VS_MUNDO = `attribute vec3 aP,aN;attribute vec2 aT;attribute vec4 aC;uniform mat4 uVP;varying vec3 vP,vN,vC;varying vec2 vT;void main(){vP=aP;vN=aN;vT=aT;vC=aC.rgb;gl_Position=uVP*vec4(aP,1.);}`;
const FS_MUNDO = (n: number, s: boolean) => `${EXT}${COMUN(n, s)}${NITIDO}
uniform sampler2D uT;uniform vec2 uTam;varying vec3 vP,vN,vC;varying vec2 vT;
void main(){
	vec4 t=texture2D(uT,nitido(vT*uTam)/uTam);vec3 a=pow(t.rgb*vC,vec3(2.2)),n=normalize(vN);
	float s=max(0.,dot(n,uSol));if(s>0.)s*=sombra(vP,n);
	vec3 l=mix(abajo(),arriba(),n.y*.5+.5)+astro()*s+luces(vP,n);
	vec3 c=a*l;c=mix(pow(t.rgb,vec3(2.2))*mix(2.6,1.1,dia()),c,smoothstep(.25,.95,t.a));
	gl_FragColor=vec4(sale(c,vP),1.);
}`;
const VS_COSA = `attribute vec3 aP,aN;attribute vec4 aC;attribute vec2 aH;uniform mat4 uVP,uB[${HUESOS}];uniform vec3 uPal[8];varying vec3 vP,vN,vC,vO,vM;varying vec2 vE;
void main(){mat4 m=uB[int(aH.x+.5)];vec4 p=m*vec4(aP,1.);float q=floor(aC.a*255.+.5);vP=p.xyz;vO=aP;vM=aN;vN=(m*vec4(aN,0.)).xyz;
	vec3 c=q>.5?uPal[int(q)]*(aC.rgb*1.41666):aC.rgb;vC=pow(c,vec3(2.2));
	float tela=q<.5?3.:q<3.5?0.:q<4.5?1.:2.;vE=vec2(aH.y/255.,tela);gl_Position=uVP*p;}`;
const FS_COSA = (n: number, s: boolean) => `${EXT}${COMUN(n, s)}
uniform sampler2D uT;uniform vec4 uTinte;uniform vec2 uA;varying vec3 vP,vN,vC,vO,vM;varying vec2 vE;
float tela(){vec3 a=abs(vM);vec2 q=(a.x>=a.y&&a.x>=a.z?vO.zy:a.y>a.z?vO.xz:vO.xy)*46.;float k=1.;
#ifdef GL_OES_standard_derivatives
	vec2 w=fwidth(q);k=1.-smoothstep(.45,1.1,max(w.x,w.y));
#endif
	q=(floor(mod(q,32.))+.5)/32.;float t=texture2D(uT,vec2((q.x+floor(vE.y+.5))*.25,q.y)).r;return mix(1.,t*1.3,k);}
void main(){
	if(uA.y<.999){vec2 g=floor(gl_FragCoord.xy/3.);if(fract(sin(dot(g,vec2(12.9,78.2)))*4375.5)>uA.y)discard;}
	vec3 n=normalize(vN),v=normalize(uOjo-vP),a=vC*tela();
	float s=max(0.,dot(n,uSol)*.85+.15);if(s>0.)s*=sombra(vP,n);
	float f=pow(1.-max(0.,dot(n,v)),3.);
	vec3 l=mix(abajo(),arriba(),n.y*.5+.5)*1.25+astro()*s+luces(vP,n);
	vec3 c=a*l+astro()*f*.34*(.35+.65*s)*(.4+a);
	c=mix(c,vC*3.4,vE.x);c=mix(c,uTinte.rgb*(.4+l*.4),uTinte.a);c=mix(c,vec3(3.2,3.,3.4),uA.x);
	gl_FragColor=vec4(sale(c,vP),1.);
}`;
const FS_HONDO = `precision highp float;void main(){vec4 e=vec4(1.,255.,65025.,16581375.)*gl_FragCoord.z;e=fract(e);e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;
const VS_CIELO = `attribute vec2 aP;uniform mat4 uI;varying vec3 vD;void main(){vD=(uI*vec4(aP,-1.,0.)).xyz;gl_Position=vec4(aP,1.,1.);}`;
const FS_CIELO = `precision highp float;uniform float uGris,uTm;varying vec3 vD;${CIELO}${FIN}
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
	vec3 d=normalize(vD);float y=max(d.y,0.),k=dot(d,uSol);
	vec3 c=mix(mix(vec3(.16,.10,.32),vec3(.028,.04,.13),smoothstep(0.,.55,y)),mix(vec3(1.5,.78,.52),vec3(.34,.34,.72),smoothstep(0.,.5,y)),dia())*(.08+.92*luna());
	c+=mix(vec3(.24,.10,.34),vec3(.5,.2,.1),dia())*luna()*pow(1.-y,7.);
	vec2 e=floor(d.xz/(y+.34)*70.);float s=h(e);c+=step(.988,s)*smoothstep(.06,.35,y)*(1.-dia())*(.5+.5*sin(uTm*2.+s*900.))*vec3(.8,.85,1.1);
	vec3 u=normalize(cross(vec3(0,1,0),uSol)),w=cross(uSol,u);vec2 m=vec2(dot(d,u),dot(d,w));m=floor(m*150.)/150.;float r=length(m);
	if(k>0.&&uAlba>-.5){float cr=step(.032,length(m-vec2(.022,.014)))+step(.018,length(m+vec2(.03,.006)))*0.;c=mix(c,mix(vec3(1.9,1.95,2.3)*(cr>.5?1.:.8),vec3(3.2,2.2,1.4),dia()),step(r,.085));c+=astro()*.34*exp(-r*7.);}
	vec2 q=d.xz/(y+.16);float nu=ru(q*1.3+uTm*.012)*.6+ru(q*3.1-uTm*.008)*.4;c=mix(c,bruma()*1.7+astro()*.12*pow(max(0.,k),4.),smoothstep(.52,.8,nu)*smoothstep(0.,.2,y)*.6);
	// Cerros en el horizonte.
	float a=atan(d.x,d.z),ce=.05+.035*sin(a*3.+1.)+.022*sin(a*7.)+.01*floor(sin(a*31.)*2.);if(d.y<ce)c=mix(vec3(.055,.045,.12),vec3(.36,.22,.30),dia())*luna();
	c=mix(c,bruma(),smoothstep(.1,-.04,d.y)*.8);gl_FragColor=vec4(tono(c),1.);
}`;
const VS_CHISPA = `attribute vec3 aP;attribute vec2 aT;attribute vec4 aC;attribute float aS;uniform mat4 uVP;varying vec2 vT;varying vec4 vC;varying float vS;void main(){vT=aT;vC=aC;vS=aS;gl_Position=uVP*vec4(aP,1.);}`;
const FS_CHISPA = `precision mediump float;uniform sampler2D uT;varying vec2 vT;varying vec4 vC;varying float vS;void main(){vec4 t=texture2D(uT,vT)*vC;if(t.a<.01)discard;gl_FragColor=vec4(t.rgb*t.a,t.a*(1.-vS));}`;

interface Prog { p: WebGLProgram; a: Record<string, number>; u: Record<string, WebGLUniformLocation | null> }
export interface Finura { /** Cuántas luces a la vez. */ luces: 4 | 8; /** Lado del mapa de sombras, o 0 sin sombras. */ sombras: 0 | 1024 | 2048 }

export class Pintor {
	private mundo!: Prog; private cosa!: Prog; private cielo: Prog; private chispa: Prog; private hondoM!: Prog; private hondoC!: Prog;
	private tex = new Map<string, WebGLTexture>(); private tam = new Map<WebGLTexture, [number, number]>();
	private plaza: { v: WebGLBuffer; i: WebGLBuffer; tramos: { tex: NombreTextura; de: number; n: number }[] } | null = null;
	private pantalla: WebGLBuffer; private bChispa: WebGLBuffer; private iChispa: WebGLBuffer;
	private fbo: WebGLFramebuffer | null = null; private mapa: WebGLTexture | null = null; private lado = 0;
	private finura: Finura = { luces: 8, sombras: 2048 };
	private aniso: { TEXTURE_MAX_ANISOTROPY_EXT: number } | null;
	private l4 = new Float32Array(32); private l3 = new Float32Array(24);
	private ms = uno();
	private vp: Float32Array = uno();
	/** Una sola matriz para lo que no se mueve. */
	readonly quieta = new Float32Array(HUESOS * 16);
	ancho = 1; alto = 1; dibujos = 0;

	constructor(readonly gl: WebGLRenderingContext) {
		for (let i = 0; i < HUESOS; i++) this.quieta.set(uno(), i * 16);
		this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
		gl.getExtension('OES_standard_derivatives');
		this.cielo = this.programa(VS_CIELO, FS_CIELO);
		this.chispa = this.programa(VS_CHISPA, FS_CHISPA);
		this.pantalla = this.bufer(new Float32Array([-1, -1, 3, -1, -1, 3]));
		this.bChispa = gl.createBuffer()!;
		const q = new Uint16Array(4096 * 6);
		for (let i = 0; i < 4096; i++) q.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
		this.iChispa = this.indices(q);
		this.tex.set('chispas', this.textura(dibujitos(), false));
		this.tex.set('telas', this.textura(telas(), false));
		gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
		this.afinar(this.finura);
	}
	/** Cambia lo que se gasta en luz y sombra. Vuelve a armar los programas. */
	afinar(f: Finura) {
		const gl = this.gl; this.finura = f;
		this.mundo = this.programa(VS_MUNDO, FS_MUNDO(f.luces, f.sombras > 0));
		this.cosa = this.programa(VS_COSA, FS_COSA(f.luces, f.sombras > 0));
		if (!f.sombras) return;
		this.hondoM ??= this.programa(VS_MUNDO, FS_HONDO); this.hondoC ??= this.programa(VS_COSA, FS_HONDO);
		const l = Math.min(f.sombras, gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
		if (l === this.lado) return;
		this.lado = l;
		if (this.mapa) gl.deleteTexture(this.mapa);
		this.mapa = gl.createTexture()!; this.fbo ??= gl.createFramebuffer()!;
		gl.bindTexture(gl.TEXTURE_2D, this.mapa);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, l, l, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
		const r = gl.createRenderbuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.bindRenderbuffer(gl.RENDERBUFFER, r);
		gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, l, l);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.mapa, 0);
		gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r);
		const bien = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		if (!bien && !gl.isContextLost()) { this.lado = 0; this.afinar({ ...f, sombras: 0 }); }
	}
	private programa(vs: string, fs: string): Prog {
		const gl = this.gl, p = gl.createProgram()!;
		for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
			const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h);
			if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h) ?? 'sombreador');
			gl.attachShader(p, h);
		}
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'enlace');
		const a: Prog['a'] = {}, u: Prog['u'] = {};
		for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i)!.name; a[n] = gl.getAttribLocation(p, n); }
		for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
		return { p, a, u };
	}
	private bufer(d: ArrayBufferView | ArrayBuffer) { const gl = this.gl, b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d as BufferSource, gl.STATIC_DRAW); return b; }
	private indices(d: Uint16Array) { const gl = this.gl, b = gl.createBuffer()!; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d as BufferSource, gl.STATIC_DRAW); return b; }
	private textura(l: Lienzo, repite = true) {
		const gl = this.gl, t = gl.createTexture()!; this.tam.set(t, [l.w, l.h]);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, l.w, l.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, l.d);
		// El detalle de los cuerpos y las chispas no lleva copias chiquitas: se leen siempre de cerca.
		const chica = !repite, pot = (l.w & (l.w - 1)) === 0 && (l.h & (l.h - 1)) === 0;
		if (!chica && pot) gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, chica ? gl.NEAREST : gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, chica ? gl.NEAREST : pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
		const w = chica || !pot ? gl.CLAMP_TO_EDGE : gl.REPEAT;
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
		if (this.aniso && !chica) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
		return t;
	}
	malla(f: Forma): Malla {
		const n = f.v.length / 12, b = new ArrayBuffer(n * 24), d = new Float32Array(b), c = new Int8Array(b), u = new Uint8Array(b), v = f.v, i = f.i;
		if (n > 65535) throw new Error('Malla muy grande');
		for (let k = 0; k < n; k++) {
			for (let q = 0; q < 3; q++) { d[k * 6 + q] = v[k * 12 + q]; c[k * 24 + 12 + q] = Math.round(v[k * 12 + 3 + q] * 127); u[k * 24 + 16 + q] = Math.min(255, Math.round(v[k * 12 + 6 + q] * (v[k * 12 + 9] ? 180 : 255))); }
			u[k * 24 + 19] = v[k * 12 + 9]; u[k * 24 + 20] = v[k * 12 + 10]; u[k * 24 + 21] = Math.round(v[k * 12 + 11] * 255);
		}
		// Los triángulos se orientan solos según las normales.
		for (let k = 0; k < i.length; k += 3) {
			const [p, q, r] = [i[k] * 12, i[k + 1] * 12, i[k + 2] * 12], ax = v[q] - v[p], ay = v[q + 1] - v[p + 1], az = v[q + 2] - v[p + 2], bx = v[r] - v[p], by = v[r + 1] - v[p + 1], bz = v[r + 2] - v[p + 2];
			const nx = v[p + 3] + v[q + 3] + v[r + 3], ny = v[p + 4] + v[q + 4] + v[r + 4], nz = v[p + 5] + v[q + 5] + v[r + 5];
			if ((ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz < 0) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; }
		}
		return { v: this.bufer(new Uint8Array(b)), i: this.indices(new Uint16Array(i)), n: i.length };
	}
	/** Devuelve la memoria de una malla que ya no se va a dibujar. */
	soltar(m?: { v: WebGLBuffer; i: WebGLBuffer } | null) { if (m) { this.gl.deleteBuffer(m.v); this.gl.deleteBuffer(m.i); } }
	ponerPlaza(t: Tablero) { const q = t.armar(); this.soltar(this.plaza); this.plaza = { v: this.bufer(q.d), i: this.indices(q.i), tramos: q.tramos }; for (const r of q.tramos) if (!this.tex.has(r.tex)) this.tex.set(r.tex, this.textura(pintar(r.tex))); }

	private activos = new Set<number>();
	private usar(p: Prog) {
		const gl = this.gl; gl.useProgram(p.p);
		const q = new Set(Object.values(p.a).filter((a) => a >= 0));
		for (const a of this.activos) if (!q.has(a)) gl.disableVertexAttribArray(a);
		for (const a of q) if (!this.activos.has(a)) gl.enableVertexAttribArray(a);
		this.activos = q;
	}
	private comun(p: Prog, e: Escena, vp: Float32Array, sol: number[]) {
		const gl = this.gl, c = e.camara, n = this.finura.luces;
		gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.uniform3f(p.u.uOjo, c.x, c.y, c.z); gl.uniform3f(p.u.uSol, sol[0], sol[1], sol[2]);
		gl.uniform1f(p.u.uAlba, e.alba); gl.uniform1f(p.u.uGris, e.gris); gl.uniform1f(p.u.uNie, e.niebla);
		this.l4.fill(0); this.l3.fill(0);
		for (let i = 0; i < n; i++) { const l = e.luces[i]; this.l4[i * 4 + 3] = 1; if (!l) { this.l4[i * 4 + 1] = -99; continue; } this.l4.set([l.x, l.y, l.z, l.radio], i * 4); this.l3.set([l.r, l.g, l.b], i * 3); }
		gl.uniform4fv(p.u.uL, this.l4.subarray(0, n * 4)); gl.uniform3fv(p.u.uLc, this.l3.subarray(0, n * 3));
		if (this.finura.sombras) { gl.uniformMatrix4fv(p.u.uMS, false, this.ms); gl.uniform1f(p.u.uPaso, 1 / this.lado); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.mapa); gl.uniform1i(p.u.uSm, 1); gl.activeTexture(gl.TEXTURE0); }
	}
	private pintarPlaza(p: Prog, color: boolean) {
		const gl = this.gl, m = this.plaza!; if (!m) return;
		gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
		gl.vertexAttribPointer(p.a.aP, 3, gl.FLOAT, false, ANCHO, 0);
		if (p.a.aT >= 0) gl.vertexAttribPointer(p.a.aT, 2, gl.FLOAT, false, ANCHO, 12);
		if (p.a.aN >= 0) gl.vertexAttribPointer(p.a.aN, 3, gl.BYTE, true, ANCHO, 20);
		if (p.a.aC >= 0) gl.vertexAttribPointer(p.a.aC, 4, gl.UNSIGNED_BYTE, true, ANCHO, 24);
		for (const t of m.tramos) {
			if (color) { const x = this.tex.get(t.tex)!, z = this.tam.get(x)!; gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform2f(p.u.uTam, z[0], z[1]); }
			gl.drawElements(gl.TRIANGLES, t.n, gl.UNSIGNED_SHORT, t.de * 2); this.dibujos++;
		}
	}
	private pintarFigura(p: Prog, f: Figura, color: boolean) {
		const gl = this.gl;
		gl.bindBuffer(gl.ARRAY_BUFFER, f.malla.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, f.malla.i);
		gl.vertexAttribPointer(p.a.aP, 3, gl.FLOAT, false, 24, 0);
		if (p.a.aN >= 0) gl.vertexAttribPointer(p.a.aN, 3, gl.BYTE, true, 24, 12);
		if (p.a.aC >= 0) gl.vertexAttribPointer(p.a.aC, 4, gl.UNSIGNED_BYTE, true, 24, 16);
		gl.vertexAttribPointer(p.a.aH, 2, gl.UNSIGNED_BYTE, false, 24, 20);
		gl.uniformMatrix4fv(p.u.uB, false, f.huesos);
		if (color) {
			gl.uniform3fv(p.u.uPal, f.paleta); const t = f.tinte;
			gl.uniform4f(p.u.uTinte, t?.[0] ?? 0, t?.[1] ?? 0, t?.[2] ?? 0, t?.[3] ?? 0); gl.uniform2f(p.u.uA, f.golpe ?? 0, f.entera ?? 1);
		}
		gl.drawElements(gl.TRIANGLES, f.malla.n, gl.UNSIGNED_SHORT, 0); this.dibujos++;
	}
	private quads(q: Quads, vp: Float32Array) {
		if (!q.n) return;
		const gl = this.gl, p = this.chispa; this.usar(p);
		gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.bindTexture(gl.TEXTURE_2D, this.tex.get('chispas')!);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.bChispa); gl.bufferData(gl.ARRAY_BUFFER, q.d.subarray(0, q.n * 10), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iChispa);
		gl.vertexAttribPointer(p.a.aP, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(p.a.aT, 2, gl.FLOAT, false, 40, 12); gl.vertexAttribPointer(p.a.aC, 4, gl.FLOAT, false, 40, 20); gl.vertexAttribPointer(p.a.aS, 1, gl.FLOAT, false, 40, 36);
		gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
		gl.drawElements(gl.TRIANGLES, Math.min(q.n / 4, 4096) * 6, gl.UNSIGNED_SHORT, 0); this.dibujos++;
		gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE);
	}
	/** Dónde cae un punto del mundo en la pantalla, de 0 a 1, o null si queda atrás. */
	enPantalla(x: number, y: number, z: number): [number, number] | null { const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return w <= 0.05 ? null : [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * 0.5 + 0.5, 0.5 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * 0.5]; }

	pintar(e: Escena) {
		const gl = this.gl, c = e.camara; this.dibujos = 0;
		// La luna está atrás de la iglesia; el sol sale del mismo lado.
		const k = 1 - Math.max(0, e.alba) * 0.45, s = [-0.42, 0.72 * k + 0.02, -0.5], l = Math.hypot(...s), sol = s.map((v) => v / l);
		const V = vista(c.x, c.y, c.z, c.giro, c.alza, c.ladeo), P = lente(c.fov, this.ancho / this.alto, 0.1, 130), vp = por(P, V); this.vp = vp;
		if (this.finura.sombras && this.plaza) {
			const R = 19, giro = Math.atan2(sol[0], sol[2]), alza = -Math.asin(sol[1]), paso = (R * 2) / this.lado;
			const L = vista(0, 0, 0, giro, alza, 0), u = L[0] * e.centro.x + L[8] * e.centro.z, w = L[1] * e.centro.x + L[9] * e.centro.z, d = L[2] * e.centro.x + L[10] * e.centro.z;
			// El centro brinca de píxel en píxel: así la orilla de las sombras no tiembla al caminar.
			const cx = Math.round(u / paso) * paso, cy = Math.round(w / paso) * paso, o = uno(); o[0] = 1 / R; o[5] = 1 / R; o[10] = -1 / 45; o[12] = -cx / R; o[13] = -cy / R; o[14] = d / 45;
			this.ms = por(o, L);
			gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.lado, this.lado); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			gl.cullFace(gl.FRONT); this.usar(this.hondoM); gl.uniformMatrix4fv(this.hondoM.u.uVP, false, this.ms); this.pintarPlaza(this.hondoM, false);
			gl.cullFace(gl.BACK); this.usar(this.hondoC); gl.uniformMatrix4fv(this.hondoC.u.uVP, false, this.ms);
			for (const f of e.figuras) if (!f.sinSombra && Math.abs(f.x - e.centro.x) < R + 3 && Math.abs(f.z - e.centro.z) < R + 3) this.pintarFigura(this.hondoC, f, false);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		}
		gl.viewport(0, 0, this.ancho, this.alto); gl.clear(gl.DEPTH_BUFFER_BIT);
		this.usar(this.cosa); this.comun(this.cosa, e, vp, sol); gl.bindTexture(gl.TEXTURE_2D, this.tex.get('telas')!); gl.uniform1i(this.cosa.u.uT, 0);
		const fx = -Math.sin(c.giro), fz = -Math.cos(c.giro);
		for (const f of e.figuras) if ((f.x - c.x) * fx + (f.z - c.z) * fz > -(f.r ?? 2.5)) this.pintarFigura(this.cosa, f, true);
		this.usar(this.mundo); this.comun(this.mundo, e, vp, sol); gl.uniform1i(this.mundo.u.uT, 0); this.pintarPlaza(this.mundo, true);
		// El cielo va de último: solo se pinta donde no quedó nada.
		gl.depthFunc(gl.LEQUAL); this.usar(this.cielo);
		const I = new Float32Array(16), t = Math.tan(c.fov / 2), a = (t * this.ancho) / this.alto;
		I[0] = V[0] * a; I[1] = V[4] * a; I[2] = V[8] * a; I[4] = V[1] * t; I[5] = V[5] * t; I[6] = V[9] * t; I[8] = V[2]; I[9] = V[6]; I[10] = V[10]; I[15] = 1;
		gl.uniformMatrix4fv(this.cielo.u.uI, false, I); gl.uniform1f(this.cielo.u.uTm, e.t % 900); gl.uniform1f(this.cielo.u.uAlba, e.alba); gl.uniform1f(this.cielo.u.uGris, e.gris); gl.uniform3f(this.cielo.u.uSol, sol[0], sol[1], sol[2]);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.pantalla); gl.vertexAttribPointer(this.cielo.a.aP, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); this.dibujos++;
		gl.depthFunc(gl.LESS);
		gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); this.quads(e.piso, vp); gl.disable(gl.POLYGON_OFFSET_FILL);
		this.quads(e.chispas, vp);
	}
}
