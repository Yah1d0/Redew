import { Event, EventDispatcher } from './events.js';
import { type list, type Err, type object, math as Math, typeOf, NameSpace } from './helpers.js';
import { Meta } from './meta.js';


export type ID = typeof ID;
export const ID = Symbol('SuperType<ID>');

export type OP = typeof OP;
export const OP = Symbol('SuperType<OP>');


export namespace SuperType {
	export type Trait<T = any>= { [ID]: T };

	export type toST<T, D = T> = T extends Trait<infer R> ? R : D;

	export type Op<op extends keyof GlobalSuperTypesRegister, T extends any[], id> =
		id extends keyof GlobalSuperTypesRegister[op] ? _ReturnType<GlobalSuperTypesRegister<T>[op][id]> : Err<[`${op}<id> is not found`, id]>;
	type _ReturnType<T> = T extends (...args: any) => any ? ReturnType<T> : Err<['ReturnType error', T]>;

	export type OpGroup<op extends keyof GlobalSuperTypesRegister = any, T extends any[] = any> = { [OP]: op, T: T };

	type getTypes<T extends any[], Acc extends any[] = []> =
		T extends [infer v, ...infer __] ? getTypes<__, list.pushToSet<Acc, toST<v, never>>> : Acc;

	export type OpSTArgs<op extends keyof GlobalSuperTypesRegister, T extends any[], Acc extends any[] = [], Ids extends any[] = getTypes<T>> =
		Ids extends [infer id, ...infer __] ? OpSTArgs<op,
			list.splitByCondition<T, Trait<id>>[1],
			[...Acc, Op<op, list.splitByCondition<T, Trait<id>>[0], id>],
			__> : OpGroup<op, [...Acc, ...T]>;

	type _safe<T> = T extends Err ? [T] : T;

	export type ResolveTypeArgsAnd<T extends any[]> =
		//@ts-expect-error HACK: :)
		list.AND<{ [K in keyof T]:
			//@ts-expect-error
			T[K] extends Trait<infer id> ? _safe<Op<'resolve', [T[K]], id>>[0] :
				T[K] extends OpGroup ? ResolveTypeArgs<T[K]> :
				T[K];
		}>;

	export type ResolveTypeArgsOr<T extends any[]> =
		//@ts-expect-error HACK: :)
		list.OR<{ [K in keyof T]:
			//@ts-expect-error
			T[K] extends Trait<infer id> ? _safe<Op<'resolve', [T[K]], id>>[0] :
				T[K] extends OpGroup ? ResolveTypeArgs<T[K]> :
				T[K];
		}>;

	export type ResolveTypeArgs<T extends OpGroup> = T extends OpGroup<infer m, infer M> ?
		m extends 'or' ? ResolveTypeArgsOr<M> :
			m extends 'and' ? ResolveTypeArgsAnd<M> :
			Err<['ResolveTypeArgs::op is not found']> :
		Err<['ResolveTypeArgs::T is not OpGroup']>;

	export type ResolveSuperType<T> = ResolveTypeArgs<OpGroup<'and', [T]>>;
}


export const META = Symbol('SuperType<META>');
export type META = typeof META;

export const IMPL = Symbol('SuperType<IMPL>');
export type IMPL = typeof IMPL;

export const $brand: unique symbol = Symbol('SuperType<brand>');
export type $brand<T extends string | number | symbol = string | number | symbol> = {
	[$brand]: { [k in T]: true };
};


export namespace st {
	export declare namespace TypeGuard {
		export type T<T extends TypeGuard> = T extends TypeGuard<infer R> ? R : never;
		export type resolve<T extends TypeGuard> = T extends TypeGuard<infer R> ? SuperType.ResolveTypeArgs<SuperType.OpGroup<'and', [R]>> : Err<['this is not TypeGuard']>;
	}
	export type TypeGuard<T = any> = (data: any) => asserts data is T;

	export type inferTfromTypeGuards<T extends TypeGuard[]> = { [K in keyof T]: TypeGuard.T<T[K]>; };

	export type InferStruct<T, Seen = never> = T extends Seen ? Err<['st::resolve', 'Cycle detected', T]> : { [K in keyof T]:
		T[K] extends Ref ? Ref.resolve<T[K]> :
			T[K] extends Type ? Type.resolve<T[K]> :
			T[K] extends Struct ? InferStruct<Struct.O<T[K]>, T | Seen> :
			// T[K] extends object ? InferStruct<T[K], T | Seen> :
			T[K] extends Err ? T[K] : Err<['st::resolve', 'Unknown type', T[K]]>;
	};

	type Infer<T> = InferStruct<{ _: T }>['_'];

	export type EnumDef = Type | Struct | Ref;

	export type ArrayModel = EnumDef[];
	export type RecordModel = { [K: PropertyKey]: EnumDef; };

	// export type IOpGroup<id extends 'and' | 'or' = any> = (TypeGuard | IOpGroup)[] & { op: id };


	export const meta = Meta<META, any, GlobalSuperTypesRegister['META']>(META).meta;
	export const impl = Meta<IMPL, any, GlobalSuperTypesRegister['IMPL']>(IMPL).meta;


	export const getTag = (type: TypeGuard): string => `${meta(type)[Symbol.toStringTag] || (type as any)[Symbol.toStringTag] || type.name}`;

	export class ParseError extends Error {
		// constructor(public type: TypeGuard, public data: any) {
		constructor(public type: Base, public data: any) {
			super(`SuperType::parse (${meta(type)[Symbol.toStringTag] || (type as any)[Symbol.toStringTag]/*  || type.name */})`);
		}
	}


	// export const or = <T extends EnumDef[]>(...args: T) => {
	// 	const f: TypeGuard<OpSTArgs<'or', { [K in keyof T]: getRawST<T[K]>; }>> = data => {
	// 		let e: unknown;
	//
	// 		for(const type of args) {
	// 			try {
	// 				(assert as any)(type, data);
	// 				return;
	// 			} catch(err) { e = err; }
	// 		}
	//
	// 		throw e;
	// 	};
	//
	// 	(f as any)[OP] = Object.assign((args as any as (TypeGuard & { [OP]: IOpGroup })[]).map(it => it[OP] || it), { op: 'or' as const }) satisfies IOpGroup<'or'>;
	//
	// 	return type(f);
	// };
	//
	// export const and = <T extends EnumDef[]>(...args: T) => {
	// 	const f: TypeGuard<OpSTArgs<'and', { [K in keyof T]: getRawST<T[K]>; }>> = data => {
	// 		for(const type of args) (assert as any)(type, data);
	// 	};
	//
	// 	(f as any)[OP] = Object.assign((args as any as (TypeGuard & { [OP]: IOpGroup })[]).map(it => it[OP] || it), { op: 'and' as const }) satisfies IOpGroup<'and'>;
	//
	// 	return type(f);
	// };


	// export const is = <T extends TypeGuard>(type: T, data: any): data is TypeGuard.resolve<T> => {
	// 	try { assert(type, data); return true; } catch(err) { return false; }
	// };

	// export const assert: (<T extends TypeGuard>(type: T, data: any) => asserts data is TypeGuard.resolve<T>) =
	// 	<T extends TypeGuard>(type: T, data: any) => type(data);

	// export const assert: (<T extends EnumDef>(def: T, data: any) => asserts data is ResolveDef<T>) =
	// 	<T extends EnumDef>(def: T, data: any) => {};
	// export const is = <T extends Type | Struct>(def: T, data: any): data is ResolveDef<T> => {
	// 	try { assert(def, data); return true; } catch(err) { return false; }
	// };



	// export type RowStruct<T> = { [K in keyof T]: getRowST<T[K]>; };

	// export type getRowST<T> =
	// 	T extends Ref ? Ref.T<T> :
	// 	T extends Type ? Type.T<T> :
	// 	T extends Struct ? Struct.O<T> :
	// 	never;


	export class Base<T = any> {
		constructor(public token: T, public parent: Base | null = null, meta: any = {}) {
			st.meta(this as any);
			st.impl(this as any);

			if(meta) st.meta(this as any, meta);
		}

		public extend(meta: any): this {
			const o = new (Object.getPrototypeOf(this).constructor)(this.token, this, meta);
			return o;
		}

		public meta(meta: GlobalSuperTypesRegister.META): this { return this.extend(meta); }

		public get impl(): GlobalSuperTypesRegister.IMPL { return st.impl(this.token); }
		public set impl(impl: GlobalSuperTypesRegister.IMPL) { st.impl(this.token, impl); }
	}


	export const isRef = (o: any): boolean => false;

	export const ref = <T extends () => any, K extends keyof ReturnType<T>>(scope: T, id: K) => new Ref(scope, id);

	export declare namespace Ref {
		export type check<T extends Ref> = ReturnType<T['scope']>[T['id']] extends Type | Struct
			? ReturnType<T['scope']>[T['id']] : Err<['Ref::invalid type', `value at key [${T['id']}] in`, ReturnType<T['scope']>]>;

		export type T<T> = T extends Ref ? check<T> : Err<['this is not (class Ref)', T]>;
		export type resolve<T> = T extends Ref ? Infer<check<T>> : Err<['this is not (class Ref)', T]>;
	}
	export class Ref<T extends () => any = any, K extends keyof ReturnType<T> = any> {
		constructor(public scope: T, public id: K) {}

		public get value(): Type | Struct { return this.scope()[this.id]; }

		declare [$brand]: $brand<'Ref'>;
	}


	export const type = <T>(parse: IParse<T>) => new Type(parse);

	export declare namespace Type {
		export type T<T> = T extends Type<infer R> ? R : never;
		export type resolve<T extends Type> = T extends Type<infer R> ? SuperType.ResolveSuperType<R> : Err<['this is not (class Type)', T]>;
	}
	export class Type<T = any> extends Base {
		constructor(public parse: IParse<T>) { super(parse); }

		// BUG:
		public is(data: unknown): data is Infer<T> { try { this.parse(data); return true; } catch(err) { return false; } }

		declare [$brand]: $brand<'Type'>;
	}


	export const struct = <T extends RecordModel | ArrayModel>(o: T) => new Struct(o);

	type Point =
		| { type: 'ref', key: PropertyKey, def: Ref }
		| { type: 'type', key: PropertyKey, def: Type }
		| { type: 'struct', key: PropertyKey, def: Struct };

	export declare namespace Struct {
		export type O<T> = T extends Struct<infer R> ? R : never;
		export type resolve<T> = T extends Struct<infer R> ? InferStruct<R> : Err<['this is not (class Struct)', T]>;
	}
	export class Struct<O extends RecordModel | ArrayModel = any> extends Base {
		public points: Point[];

		constructor(o: O) {
			super(o);

			if(typeof o !== 'object' || o === null) throw new Error('o is not object');

			const res: any = [];

			const _resolve = (key: PropertyKey, def: EnumDef): Point => {
				if(def instanceof Ref) {
					return { type: 'ref', key, def };
				} else if(def instanceof Struct) {
					return { type: 'struct', key, def };
				} else if(def instanceof Type) {
					return { type: 'type', key, def };
				} else {
					throw new Error();
				}
			};

			for(const key of Object.keys(o)) res.push(_resolve(key, (o as any)[key]));

			this.points = res;
		}

		public parse(data: unknown): InferStruct<O> { return data as InferStruct<O>; }

		declare [$brand]: $brand<'Struct'>;
	}


	export const define = <T>(
		token: T extends RecordModel | ArrayModel ? T : IParse<T>,
		meta?: GlobalSuperTypesRegister.META
	) => new Base<T extends RecordModel | ArrayModel ? T : IParse<T>>(token, null, meta);
	export const extend = <T>(type: Base, meta: GlobalSuperTypesRegister.META) => {
		const o = new (Object.getPrototypeOf(type).constructor)(type.token, type, meta);
		return o;
	};


	export const parse = (data: unknown) => {};


	export type infer<T> = Infer<T>;
}

//@ts-expect-error
st[Symbol.toStringTag] = 'SuperType';

declare global {
	namespace GlobalSuperTypesRegister {
		interface META {
			description?: string;
			[Symbol.toStringTag]?: string;
		}

		interface IMPL {
			// BUG: any type
		}

		interface and<T extends any[]> {}
		interface or<T extends any[]> {}
		interface resolve<T extends any[]> {}
	}

	interface GlobalSuperTypesRegister<T extends any[] = any> {
		META: GlobalSuperTypesRegister.META;
		IMPL: GlobalSuperTypesRegister.IMPL;

		and: GlobalSuperTypesRegister.and<T>;
		or: GlobalSuperTypesRegister.or<T>;
		resolve: GlobalSuperTypesRegister.resolve<T>;
	}
}

interface Ist {
	define(): void;
	extend(): void;
	copy(): void;
	parse(): void;
	iterator(): void;
}

interface IType<T = any> {
	parse(data: unknown): Z.T<T>;
	copy(): IType<T>;
	iterator(): Generator<{ key: any, type: Z, meta: any }, void, void>;
}


type IParse<T = any> = (data: any) => asserts data is T;

export type Struct = { [x: PropertyKey]: /* Struct |  */Z };

export type InferStruct<T, Seen = never> = T extends Seen ? Err<['st::resolve', 'Cycle detected', T]> : { [K in keyof T]:
	Z.O<T[K]> extends st.TypeGuard ? st.TypeGuard.T<Z.O<T[K]>> :
		Z.O<T[K]> extends Struct ? InferStruct<Z.O<T[K]>, T | Seen> :
		// T[K] extends Struct ? InferStruct<T, T | Seen> :
		T[K] extends Err ? T[K] : Err<['unknown def', T[K]]>;
};

declare namespace Z {
	export type O<T> = T extends Z<infer R> ? R : Err<['this is not Z', T]>;
	export type T<T> = InferStruct<{ _: T }>['_'];

}
class Z<O extends IParse | Struct = any> {
	constructor(public o: O, public extend: Z | null = null, meta?: any) {
		if(extend) st.meta.extend(this, extend, meta);
	}

	public assert(data: unknown): asserts data is Z.T<O> {}
	public is(data: unknown): data is Z.T<O> { return false; }

	public meta(meta: any): Z<O> { return new Z(this.o, this, meta); }

	public *iterator(this: Z<O>, key?: string) {
		if(typeof this.o === 'function') yield { key, type: this };

		for(const id in this.o) {
			const o = this.o[id];

			yield { key: id, type: o };
		}
	}
}

export namespace z {
	export const define = <T extends st.TypeGuard | Struct>(o: T) => new Z(o);
	export const extend = <T extends st.TypeGuard | Struct>(extend: Z, o: T) => new Z(o, extend);
}


// const number = z.define((data: any): asserts data is number => {});
//
// const a = z.define({
// 	any_number: number.meta({ kwkw: 93 }),
// 	rec: z.define({
// 		number8: number
// 	}).meta({ description: 'kskswk kdkw eoqdow' })
// });
//
// const aa: Z.T<typeof a> = {
// 	any_number: 3,
// 	rec: {
// 		number8: 92
// 	}
// };
//
// const Vue = (p: { type: Z }) => '';
//
// const resolve = (type: Z) => {
// 	if(typeof type.o === 'function') return resolvePlain(type);
// 	else return resolveStruct(type);
// };
//
// const resolvePlain = (type: Z) => {
// 	let text = '';
//
// 	text += Vue({ type });
//
// 	return text;
// };
//
// const resolveStruct = (t: Z) => {
// 	let text = '';
//
// 	for(const { key, type } of t.iterator()) {
// 		text += `label: ${key}\n`;
// 		text += resolve(type);
// 	}
//
// 	return text;
// };
//
//
// const type1 = st.define<number>((data: any) => data);
// type1;





const NOOP = Symbol('NOOP');
type NOOP = typeof NOOP;


export declare namespace UiToken {
	export type err = string[];
	export type res<T> = [T, err];
}
export class UiToken<T> extends EventDispatcher {
	public '@change' = new Event<UiToken<T>, [value: T]>(this);

	protected _value!: T;
	public get value(): T { return this.token(this._value)[0]; }
	public set value(v: T) {
		if(this._value === v) return;

		const [value, err] = this.token(v);

		if(err.length) err.forEach(err => console.error(err));

		this._value = value;

		this['@change'].emit(this._value);
	}

	protected static _default: unknown = NOOP as any;
	public static get default(): typeof this['_default'] {
		if(this._default === NOOP) throw new Error('"default" is not found');
		return this._default;
	}
	public static set default(v: typeof this['_default']) { this._default = v; }

	protected _default: T | NOOP = NOOP;
	public get default(): T { return this._default !== NOOP ? this._default : (this.constructor as any).default; }
	public set default(v: T) { this._default = v; }

	constructor(_default: T | NOOP = NOOP) {
		super();

		if(_default !== NOOP) this.default = _default;
		this.value = this.default;
	}

	public token(value: T): UiToken.res<T> { return [this.default, []]; }
}


class UiTokenNumber extends UiToken<number> {
	declare public static default: number;
	public static override _default: number = 0;

	constructor(value: number = 0) { super(value); }

	public min: number = -Math.INF;
	public max: number = +Math.INF;

	public range({ min = -Math.INF, max = +Math.INF }: { min?: number, max?: number }): this {
		this.min = min;
		this.max = max;
		return this;
	}

	public multiplicity: number = 0;
	public mult(multiplicity: number = 0) {
		this.multiplicity = multiplicity;
		return this;
	}

	public override token(value: number): UiToken.res<number> {
		const err: UiToken.err = [];

		if(typeOf(value) !== 'number') { err.push('Error: value is not number');
			value = +value;

			if(Number.isNaN(value)) throw new Error(err[0]);

			return [value, err];
		}

		if(value > this.max || value < this.min) { err.push('Warn: value is not range');
			value = Math.clamp(this.min, value, this.max);
		}

		if(this.multiplicity && value % this.multiplicity === 0) { err.push('Error: value is not multiplicity');
			value = Math.ceil(value / this.multiplicity) * this.multiplicity;
		}

		return [value, err];
	}
}


const number = new UiTokenNumber().range({ max: 82 }).mult(4);

number.range({ max: 10 }).mult(3);



export class UiTokenString extends UiToken<string> {
	declare public static default: string;
	public static override _default: string = '';

	constructor(value: string = '') { super(value); }

	public min: number = 0;
	public max: number = +Math.INF;

	public range({ min = 0, max = +Math.INF }: { min?: number, max?: number }): this {
		this.min = min;
		this.max = max;
		return this;
	}

	public match_exp: RegExp | string | null = null;
	public match(match: RegExp | string | null): this {
		this.match_exp = match;
		return this;
	}

	public override token(value: string): UiToken.res<string> {
		const err: UiToken.err = [];

		if(typeOf(value) !== 'string') { err.push('Error: value is not string');
			value = String(value);
		}

		const l = Math.clamp(this.min, value.length, this.max);
		if(l > this.max || l < this.min) { err.push('Warn: value is not range');
			value = value.slice(0, l);
		}

		if(this.match_exp && value.match(this.match_exp)) err.push('Error: value is not matched');

		return [value, err];
	}
}



export class UiTokenObject<T extends Record<PropertyKey, UiToken<any>>> extends UiToken<T> {
	public static override _default: null = null;

	constructor(value: T) { super(value); }

	public override token(value: T): UiToken.res<T> {
		const err: UiToken.err = [];

		return [value, err];
	}
}


type _Vector2 = { x: UiTokenNumber; y: UiTokenNumber; };

export class UiTokenVector2 extends UiTokenObject<_Vector2> {
	public override token(value: _Vector2): UiToken.res<_Vector2> {
		const err: UiToken.err = [];
		return [value, err];
	}
}
