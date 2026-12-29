// Los números del juego. Tiempos en tics (60 por segundo), distancias en metros.
export const TICS = 60, DT = 1 / TICS;

// ── Gente ─────────────────────────────────────────────────────────────────────────────────────────
export type Oficio = 'herrera' | 'electricista' | 'curandera' | 'pescador' | 'bombera' | 'cocinero';
export interface DatosOficio { nombre: string; rol: string; que: string; vida: number; paso: number; segundo: string; habilidad: string; enfria2: number; enfria3: number }
/** `rol`: para qué sirve en un equipo, dicho en dos palabras. */
export const OFICIOS: Record<Oficio, DatosOficio> = {
	herrera: { nombre: 'Herrera', rol: 'Aguanta y arregla', que: 'Pelea pegada a ellos. Resiste más y repara lo que esté golpeado. Construye con hierro.', vida: 150, paso: 5.7, segundo: 'Herradura', habilidad: 'Yunque', enfria2: 200, enfria3: 480 },
	electricista: { nombre: 'Electricista', rol: 'Tumba de lejos', que: 'Los para a distancia y su corriente salta de uno a otro. Construye máquinas que pelean solas.', vida: 100, paso: 5.4, segundo: 'Corrientazo', habilidad: 'Cortocircuito', enfria2: 240, enfria3: 600 },
	curandera: { nombre: 'Curandera', rol: 'Cura y levanta', que: 'Mantiene a todos de pie. Cura mientras pelea, duerme a los muertos y levanta a quien caiga. Construye con humo y abejas.', vida: 115, paso: 5.5, segundo: 'Humo', habilidad: 'Corro', enfria2: 330, enfria3: 840 },
	pescador: { nombre: 'Pescador', rol: 'Amarra y junta', que: 'Los junta y los amarra para que los demás los rematen. Su Ola se lleva a todos por delante. Construye trampas.', vida: 120, paso: 5.6, segundo: 'Red', habilidad: 'Ola', enfria2: 270, enfria3: 660 },
	bombera: { nombre: 'Bombera', rol: 'Provoca y protege', que: 'Llama la atención para que dejen en paz a los demás. Su Cortina de agua cuida el farol. Construye para alejarlos.', vida: 145, paso: 5.5, segundo: 'Sirena', habilidad: 'Cortina', enfria2: 480, enfria3: 780 },
	cocinero: { nombre: 'Cocinero', rol: 'Alimenta y distrae', que: 'Les tira una Carnada y se olvidan de todo. Con su Sazón el equipo entero pega más fuerte. Construye con candela.', vida: 125, paso: 5.5, segundo: 'Carnada', habilidad: 'Sazón', enfria2: 540, enfria3: 840 }
};
export const LISTA_OFICIOS = Object.keys(OFICIOS) as Oficio[];
/** Cada clase es de mujer o de hombre, como quieras; si no escoges, sale como nació en el pueblo. */
export type Genero = 'mujer' | 'hombre';
export const GENEROS: Genero[] = ['mujer', 'hombre'];
export const NATURAL: Record<Oficio, Genero> = { herrera: 'mujer', electricista: 'hombre', curandera: 'mujer', pescador: 'hombre', bombera: 'mujer', cocinero: 'hombre' };
const SE_LLAMA: Record<Oficio, Record<Genero, string>> = { herrera: { mujer: 'Herrera', hombre: 'Herrero' }, electricista: { mujer: 'Electricista', hombre: 'Electricista' }, curandera: { mujer: 'Curandera', hombre: 'Curandero' }, pescador: { mujer: 'Pescadora', hombre: 'Pescador' }, bombera: { mujer: 'Bombera', hombre: 'Bombero' }, cocinero: { mujer: 'Cocinera', hombre: 'Cocinero' } };
export const generoDe = (o: Oficio, ropa?: { cuerpo?: Genero | '' }): Genero => ropa?.cuerpo || NATURAL[o];
export const nombreDe = (o: Oficio, ropa?: { cuerpo?: Genero | '' }) => SE_LLAMA[o][generoDe(o, ropa)];
export const CUERPO = { radio: 0.38, hombro: 1.25, alto: 1.75 };
export const ESQUIVE = { dura: 15, v: 14.5, limpio: 13, vuelve: 135, cargas: 2 };
export const TUMBADO = { aguanta: 25 * TICS, levanta: 2 * TICS, cerca: 1.9, vela: 150, vida: 0.5 };

/** Cuánto espera el siguiente golpe de la cadena antes de volver a empezar. */
export const CADENA = 26;
export const HERRADURA = { v: 21, dano: 32, rebotes: 2, salto: 7, aturde: 24, vive: 80 };
export const YUNQUE = { vuela: 26, largo: 4.6, radio: 3.6, dano: 92, empuja: 11, aturde: 70, congela: 8 };
export const CLAVADORA = { recarga: 78 };
export const CORRIENTAZO = { dura: 22, pega: 6, alcance: 3.3, arco: 1.05, dano: 26, empuja: 12, aturde: 46, congela: 5 };
export const CORTO = { alcance: 15, salto: 5.5, saltos: 7, dano: 58, aturde: 90, carga: 6 * TICS };

/** El Humo de la Curandera duerme; su Corro cura y levanta a quien esté adentro. */
export const HUMO = { alcance: 12, radio: 2.8, dura: 170 };
export const CORRO = { radio: 5, dura: 330 };

/** La Red cae donde está el montón, los junta y los amarra. La Ola corre hacia el frente y se los lleva. */
export const RED = { alcance: 13, radio: 3.2, dano: 14, dura: 105 };
export const OLA = { v: 11.5, vive: 72, ancho: 2.7, dano: 34, aturde: 26, moja: 330 };
/** Lo que duele de más la corriente en un mojado, y lo que un amarrado recibe de quien sea. */
export const MOJADO = 1.6, AMARRADO = 1.12;

/** Con la Sirena dejan lo que estén haciendo y van por ella. La Cortina los empuja, los moja y cubre el farol. */
export const SIRENA = { radio: 9, dura: 270, duele: 0.65 };
export const CORTINA = { radio: 4.6, dura: 330, dano: 7, empuja: 6, deja: 0.3 };
/** La Carnada los llama de lejos y al rato revienta. Con Sazón todos pegan más y andan más ligero. */
export const CARNADA = { alcance: 12, llama: 7.5, dura: 210, radio: 3, dano: 48 };
export const SAZON = { radio: 6.5, dura: 480, fuerza: 0.25, paso: 1.1, cura: 14 };
/** Cuántos polvos del Extintor hacen falta para que uno quede tieso de frío, y por cuánto. */
export const HIELO = { junta: 9, dura: 84, duele: 1.35 };

// ── Obras ─────────────────────────────────────────────────────────────────────────────────────────
export type ClaseObra = 'barricada' | 'abrojos' | 'torreta' | 'reflector' | 'puchero' | 'trampa' | 'barril' | 'reja' | 'martinete' | 'bobina' | 'incensario' | 'catre' | 'panal' | 'garfio' | 'jabon' | 'hidrante' | 'muneco' | 'espuma' | 'tanque' | 'aceite';
/** Lo que construye cada clase: la barricada es de todos y lo demás es suyo. El orden es el de los botones. */
export const OBRAS_DE: Record<Oficio, ClaseObra[]> = {
	herrera: ['barricada', 'reja', 'abrojos', 'martinete'],
	electricista: ['barricada', 'torreta', 'bobina', 'reflector'],
	curandera: ['barricada', 'panal', 'incensario', 'catre'],
	pescador: ['barricada', 'garfio', 'trampa', 'jabon'],
	bombera: ['barricada', 'hidrante', 'muneco', 'espuma'],
	cocinero: ['barricada', 'tanque', 'aceite', 'puchero']
};
/** Con este número no se pone nada: se recoge lo que se apunta. */
export const RECOGE = 5;
/** Todas, con lo que ya trae el mapa. El orden viaja por la red: las nuevas van al final. */
export const TODAS_OBRAS: ClaseObra[] = ['barricada', 'abrojos', 'torreta', 'reflector', 'puchero', 'trampa', 'barril', 'reja', 'martinete', 'bobina', 'incensario', 'catre', 'panal', 'garfio', 'jabon', 'hidrante', 'muneco', 'espuma', 'tanque', 'aceite'];
/** `tope`: las que puede tener una persona que juega sola; con más gente baja, y entre todos suman más. */
export const OBRAS: Record<ClaseObra, { nombre: string; que: string; precio: number; vida: number; w: number; d: number; tope: number }> = {
	barricada: { nombre: 'Barricada', que: 'Los frena. Tú la saltas y los clavos pasan.', precio: 20, vida: 170, w: 2, d: 0.7, tope: 20 },
	reja: { nombre: 'Reja', que: 'De hierro: aguanta el doble y le duele a quien le pega.', precio: 35, vida: 400, w: 2, d: 0.7, tope: 8 },
	abrojos: { nombre: 'Abrojos', que: 'Hierros en el piso: cortan y hacen caminar lento.', precio: 30, vida: 60, w: 2, d: 2, tope: 10 },
	martinete: { nombre: 'Martinete', que: 'Un mazo que cae solo sobre los que se arrimen.', precio: 75, vida: 170, w: 1, d: 1, tope: 4 },
	torreta: { nombre: 'Torreta', que: 'Dispara sola a lo que se acerque.', precio: 90, vida: 120, w: 1, d: 1, tope: 3 },
	bobina: { nombre: 'Bobina', que: 'Suelta un rayo que salta de uno a otro.', precio: 95, vida: 110, w: 1, d: 1, tope: 2 },
	reflector: { nombre: 'Reflector', que: 'A los que alumbra les duele más, van lentos y no se pueden esconder.', precio: 35, vida: 110, w: 1, d: 1, tope: 4 },
	panal: { nombre: 'Panal', que: 'Sus abejas pican de lejos y envenenan.', precio: 70, vida: 120, w: 1, d: 1, tope: 3 },
	incensario: { nombre: 'Incensario', que: 'Cada rato echa un humo que duerme a los que estén cerca.', precio: 60, vida: 120, w: 1, d: 1, tope: 3 },
	catre: { nombre: 'Catre', que: 'Cura poco a poco y levanta solo a quien se caiga cerca.', precio: 55, vida: 130, w: 1, d: 1, tope: 2 },
	garfio: { nombre: 'Garfio', que: 'Engancha al que esté más lejos y lo trae amarrado.', precio: 60, vida: 150, w: 1, d: 1, tope: 4 },
	trampa: { nombre: 'Trampa', que: 'Una red en el piso: amarra a los que la pisen. Sirve ocho veces.', precio: 30, vida: 80, w: 2, d: 2, tope: 8 },
	jabon: { nombre: 'Jabón', que: 'Piso resbaloso: el que lo pisa se va de boca.', precio: 20, vida: 50, w: 2, d: 2, tope: 8 },
	hidrante: { nombre: 'Hidrante', que: 'Un chorro que los empuja hacia atrás y los moja.', precio: 65, vida: 170, w: 1, d: 1, tope: 3 },
	muneco: { nombre: 'Muñeco', que: 'De práctica: suena, los llama y aguanta los golpes por ti.', precio: 50, vida: 260, w: 1, d: 1, tope: 2 },
	espuma: { nombre: 'Espuma', que: 'Los hace ir lento y los va congelando.', precio: 30, vida: 70, w: 2, d: 2, tope: 8 },
	tanque: { nombre: 'Tanque', que: 'Pégale y explota, o espera a que ellos lo golpeen.', precio: 25, vida: 40, w: 1, d: 1, tope: 6 },
	aceite: { nombre: 'Aceite', que: 'Hirviendo en el piso: quema a los que pasan.', precio: 25, vida: 80, w: 2, d: 2, tope: 8 },
	puchero: { nombre: 'Sancocho', que: 'Cura a quien se le arrime, hasta que se acabe.', precio: 40, vida: 140, w: 1, d: 1, tope: 3 },
	barril: { nombre: 'Barril', que: 'Pégale y explota, con todos los que tenga cerca.', precio: 0, vida: 10, w: 0.8, d: 0.8, tope: 0 }
};
/** Lo que le queda del tope a cada quien según cuántos juegan: entre cuatro ponen el doble que uno solo. */
export const REPARTE = [1, 1, 0.75, 0.6, 0.5];
export const BARRIL = { radio: 3.6, dano: 120, quema: 200, duele: 14 };
export const TORRETA = { alcance: 10.5, cada: 30, dano: 7, gira: 0.12 };
/** El haz del Reflector sale hacia donde miraba quien lo puso. */
export const REFLECTOR = { largo: 11, arco: 0.56, duele: 1.25, paso: 0.7 };
export const PUCHERO = { radio: 3.4, cada: 15, cura: 1.4, gasta: 0.7 };
export const TRAMPA = { radio: 2, amarra: 130, vuelve: 420 };
export const ABROJOS = { cada: 26, dano: 7, lento: 0.45 };
export const REJA = { pua: 1.5 };
export const MARTINETE = { alcance: 2.2, radio: 2.7, cada: 165, dano: 34, empuja: 7, aturde: 42 };
export const BOBINA = { alcance: 6, cada: 180, dano: 12, saltos: 4, aturde: 26 };
export const PANAL = { alcance: 7.5, cada: 95, dano: 4, veneno: 50 };
export const INCENSARIO = { alcance: 3.2, radio: 2.7, cada: 640, dura: 110 };
export const CATRE = { radio: 3, cada: 30, cura: 1, levanta: 150, gasta: 30 };
export const GARFIO = { alcance: 11, cada: 130, dano: 30, amarra: 90 };
export const JABON = { aturde: 75, empuja: 7, vuelve: 180 };
export const HIDRANTE = { alcance: 6, arco: 0.38, abre: 80, cada: 320, empuja: 4.5, dano: 2 };
export const MUNECO = { llama: 6.5 };
export const ESPUMA = { cada: 20, frio: 2, gasta: 0.35 };
export const ACEITE = { cada: 24, quema: 170 };
export const TANQUE = { radio: 3.6, dano: 140 };

// ── Muertos ───────────────────────────────────────────────────────────────────────────────────────
export type ClaseMuerto = 'tieso' | 'apurao' | 'soplon' | 'lapidao' | 'pala' | 'capitan' | 'matojo' | 'toldero' | 'tuli' | 'globero' | 'tamborero' | 'diablico';
export const LISTA_MUERTOS: ClaseMuerto[] = ['tieso', 'apurao', 'soplon', 'lapidao', 'pala', 'capitan', 'matojo', 'toldero', 'tuli', 'globero', 'tamborero', 'diablico'];
export const esJefe = (c: ClaseMuerto) => c === 'pala' || c === 'capitan' || c === 'tuli' || c === 'diablico';
export interface DatosMuerto { nombre: string; vida: number; paso: number; radio: number; alto: number; dano: number; alcance: number; avisa: number; descansa: number; /** Qué tanto resiste empujones. */ peso: number; paga: number; /** Lo que le hace al farol o a una obra por golpe. */ rompe: number }
export const MUERTOS: Record<ClaseMuerto, DatosMuerto> = {
	tieso: { nombre: 'Tieso', vida: 56, paso: 2.75, radio: 0.38, alto: 1.72, dano: 14, alcance: 1.45, avisa: 20, descansa: 38, peso: 1, paga: 2, rompe: 12 },
	apurao: { nombre: 'Apurao', vida: 34, paso: 5.5, radio: 0.34, alto: 1.35, dano: 11, alcance: 1.45, avisa: 13, descansa: 30, peso: 0.8, paga: 2, rompe: 7 },
	soplon: { nombre: 'Soplón', vida: 58, paso: 2.7, radio: 0.42, alto: 1.8, dano: 7, alcance: 1.4, avisa: 30, descansa: 50, peso: 1.1, paga: 4, rompe: 5 },
	lapidao: { nombre: 'Lapidao', vida: 105, paso: 2, radio: 0.5, alto: 1.95, dano: 26, alcance: 1.65, avisa: 32, descansa: 60, peso: 2.6, paga: 5, rompe: 26 },
	pala: { nombre: 'Don Pala', vida: 3400, paso: 2.5, radio: 0.95, alto: 3.3, dano: 30, alcance: 3.5, avisa: 42, descansa: 60, peso: 14, paga: 150, rompe: 90 },
	capitan: { nombre: 'El Capitán', vida: 3700, paso: 2.35, radio: 0.95, alto: 3.3, dano: 30, alcance: 3.5, avisa: 42, descansa: 60, peso: 14, paga: 150, rompe: 90 },
	matojo: { nombre: 'Matojo', vida: 58, paso: 5.1, radio: 0.42, alto: 1.6, dano: 15, alcance: 1.5, avisa: 15, descansa: 34, peso: 1, paga: 4, rompe: 8 },
	toldero: { nombre: 'Toldero', vida: 120, paso: 2.2, radio: 0.46, alto: 1.95, dano: 12, alcance: 1.5, avisa: 28, descansa: 55, peso: 1.9, paga: 7, rompe: 10 },
	tuli: { nombre: 'La Tulivieja', vida: 3500, paso: 2.8, radio: 0.9, alto: 3.2, dano: 30, alcance: 3.5, avisa: 42, descansa: 60, peso: 14, paga: 150, rompe: 90 },
	globero: { nombre: 'Globero', vida: 52, paso: 2.9, radio: 0.4, alto: 1.75, dano: 12, alcance: 1.45, avisa: 22, descansa: 40, peso: 0.7, paga: 4, rompe: 14 },
	tamborero: { nombre: 'Tamborero', vida: 88, paso: 2.6, radio: 0.44, alto: 1.8, dano: 13, alcance: 1.45, avisa: 24, descansa: 46, peso: 1.3, paga: 7, rompe: 10 },
	diablico: { nombre: 'El Diablico', vida: 3600, paso: 3, radio: 0.9, alto: 3.3, dano: 30, alcance: 3.5, avisa: 42, descansa: 60, peso: 14, paga: 150, rompe: 90 }
};
/** El Matojo se hace mata mientras lo estén mirando de lejos, hasta que se cansa. */
export const ESCONDE = { cerca: 3.8, lejos: 19, arco: 0.86, aguanta: 5 * TICS };
/** Bajo el toldo del Toldero a los demás les duele la mitad. */
export const TOLDO = { radio: 3.6, deja: 0.5 };
/** El Globero flota por encima de las obras hasta que le revientan los globos. */
export const GLOBOS = { trae: 3, alto: 1.15, cae: 55 };
/** Cerca del Tamborero los demás andan y pegan más rápido; él se queda atrás. */
export const TAMBOR = { radio: 7, paso: 1.32, lejos: 8 };
/** La candela que deja El Diablico en el piso. */
export const CANDELA = { r: 1.35, dura: 190, dano: 8 };
/** La lápida del Lapidao: para los clavos por delante hasta que se rompe. */
export const LAPIDA = { vida: 85, clavo: 0.5, mazo: 1.6 };
/** El Soplón no pega: sopla el farol desde lejos. */
export const SOPLO = { lejos: 4.2, dano: 2, cada: 24 };
export const VIVOS = 34;

export const FAROL = { vida: 700, sana: 0.35 };
export const CLAVOS = { empieza: 90, oleada: 30 };
export const OLLA = { sale: 0.05, cura: 34, dura: 25 * TICS, cerca: 1.1 };
/** Preparación: la primera es corta, para entrar rápido en calor. */
export const PREPARA = { primera: 22 * TICS, otras: 30 * TICS, desvelo: 20 * TICS, marcha: 18 * TICS, antes: 3 * TICS };

export interface Oleada { muertos: Partial<Record<ClaseMuerto, number>>; puertas: number[]; ritmo: number }
/** Ocho campanadas. Puertas: 0 cementerio, 1 callejón, 2 río, 3 cañaveral. */
export const OLEADAS: Oleada[] = [
	{ muertos: { tieso: 16 }, puertas: [0], ritmo: 50 },
	{ muertos: { tieso: 24, apurao: 6 }, puertas: [0], ritmo: 38 },
	{ muertos: { tieso: 26, apurao: 16 }, puertas: [0, 1], ritmo: 32 },
	{ muertos: { tieso: 32, apurao: 12, soplon: 5 }, puertas: [1, 3], ritmo: 29 },
	{ muertos: { tieso: 34, apurao: 14, lapidao: 9 }, puertas: [0, 2], ritmo: 27 },
	{ muertos: { tieso: 38, apurao: 30, soplon: 6, lapidao: 5 }, puertas: [0, 1, 3], ritmo: 22 },
	{ muertos: { tieso: 46, apurao: 28, soplon: 7, lapidao: 12 }, puertas: [0, 1, 2, 3], ritmo: 20 },
	{ muertos: { pala: 1, tieso: 36, apurao: 18, lapidao: 4 }, puertas: [0, 1, 2, 3], ritmo: 80 }
];
/** El Puerto: 0 bodega, 1 muelle, 2 mar, 3 patio. Vienen más rápidos y casi siempre por dos lados. */
export const OLEADAS_PUERTO: Oleada[] = [
	{ muertos: { tieso: 18, apurao: 2 }, puertas: [1], ritmo: 48 },
	{ muertos: { tieso: 20, apurao: 12 }, puertas: [1, 3], ritmo: 37 },
	{ muertos: { tieso: 26, apurao: 14, soplon: 3 }, puertas: [2], ritmo: 33 },
	{ muertos: { tieso: 30, apurao: 14, lapidao: 6 }, puertas: [0, 1], ritmo: 29 },
	{ muertos: { tieso: 26, apurao: 28, soplon: 6 }, puertas: [2, 3], ritmo: 25 },
	{ muertos: { tieso: 38, apurao: 24, soplon: 4, lapidao: 9 }, puertas: [0, 1, 2], ritmo: 22 },
	{ muertos: { tieso: 44, apurao: 34, soplon: 7, lapidao: 10 }, puertas: [0, 1, 2, 3], ritmo: 20 },
	{ muertos: { capitan: 1, tieso: 34, apurao: 24, soplon: 2 }, puertas: [0, 1, 2, 3], ritmo: 78 }
];
/** El Cafetal: 0 monte, 1 quebrada, 2 camino, 3 beneficio. Entre las matas no se ve quién viene. */
export const OLEADAS_CAFETAL: Oleada[] = [
	{ muertos: { tieso: 17, apurao: 2 }, puertas: [0], ritmo: 48 },
	{ muertos: { tieso: 21, apurao: 10 }, puertas: [0, 1], ritmo: 37 },
	{ muertos: { tieso: 23, apurao: 8, matojo: 6 }, puertas: [3], ritmo: 33 },
	{ muertos: { tieso: 29, apurao: 10, toldero: 3 }, puertas: [1, 2], ritmo: 30 },
	{ muertos: { tieso: 28, apurao: 6, matojo: 10, soplon: 5 }, puertas: [0, 3], ritmo: 26 },
	{ muertos: { tieso: 34, apurao: 20, toldero: 4, lapidao: 5 }, puertas: [0, 1, 2], ritmo: 22 },
	{ muertos: { tieso: 38, apurao: 20, matojo: 13, toldero: 4, soplon: 5 }, puertas: [0, 1, 2, 3], ritmo: 20 },
	{ muertos: { tuli: 1, tieso: 32, apurao: 18, matojo: 8, toldero: 2 }, puertas: [0, 1, 2, 3], ritmo: 78 }
];
/** La Feria: 0 la rueda, 1 el toldo de baile, 2 la entrada, 3 las fondas. Unos vienen flotando y otros a ritmo de tambor. */
export const OLEADAS_FERIA: Oleada[] = [
	{ muertos: { tieso: 18, apurao: 3 }, puertas: [2], ritmo: 47 },
	{ muertos: { tieso: 20, apurao: 12 }, puertas: [2, 3], ritmo: 37 },
	{ muertos: { tieso: 24, apurao: 9, globero: 5 }, puertas: [1], ritmo: 33 },
	{ muertos: { tieso: 29, apurao: 12, tamborero: 2 }, puertas: [0, 1], ritmo: 29 },
	{ muertos: { tieso: 28, apurao: 12, globero: 8, soplon: 4 }, puertas: [1, 3], ritmo: 26 },
	{ muertos: { tieso: 34, apurao: 22, tamborero: 3, lapidao: 5 }, puertas: [0, 2, 3], ritmo: 22 },
	{ muertos: { tieso: 38, apurao: 24, globero: 9, tamborero: 3, lapidao: 4, soplon: 3 }, puertas: [0, 1, 2, 3], ritmo: 20 },
	{ muertos: { diablico: 1, tieso: 32, apurao: 18, globero: 4, tamborero: 2 }, puertas: [0, 1, 2, 3], ritmo: 78 }
];
export const vidaDe = (c: ClaseMuerto, oleada: number, gente: number) => Math.round(MUERTOS[c].vida * (esJefe(c) ? 0.35 + 0.65 * gente : (1 + 0.12 * (oleada - 1)) * (0.9 + 0.1 * gente)));
export const cuantos = (n: number, gente: number) => Math.round(n * (0.35 + 0.65 * gente));
