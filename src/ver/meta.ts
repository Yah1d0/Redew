import { object as Object } from './helpers';

interface _ {}

export const Meta = <const META extends symbol, O extends object = object, IMeta extends _ = _>(META: META) => {
	function meta<T extends O, M extends IMeta>(o: T): M;
	function meta<T extends O, M extends IMeta>(o: T, meta: M): M;
	function meta<T extends O, M extends IMeta>(o: T, meta?: M): M {
		if(!Object.hasOwn(o, META)) {
			Object.defineProperty(o, META, {
				value: Object.create(Object.getPrototypeOf(o)[META] || null), writable: false, enumerable: false, configurable: false
			});
		}

		if(meta) Object.fullassign((o as any)[META], meta);

		return (o as any)[META];
	};
	const _meta = meta;

	meta.has = <T extends O>(o: T): boolean => Boolean((o as any)[META]);

	meta.init = <T extends O>(o: T, meta: IMeta): T => {
		if(_meta.has(o)) {
			throw new Error(`Object exist meta (${String(META)})[${
				(o as any)[Symbol.toStringTag] || typeof o === 'function' && (o as any).name || String(o)
			}]`);}
		_meta(o, meta);
		return o;
	};

	meta.extend = <T extends O, P extends O>(o: T, proto: P, meta?: IMeta) => {
		if(!Object.hasOwn(o, META)) {
			Object.defineProperty(o, META, {
				value: Object.create(_meta(proto) || null), writable: false, enumerable: false, configurable: false
			});
		}

		if(meta) Object.fullassign((o as any)[META], meta);

		return (o as any)[META];
	};

	return { meta, META };
};
