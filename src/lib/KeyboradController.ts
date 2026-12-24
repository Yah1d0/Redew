import { Event, EventDispatcher } from 'ver/events';

export class KeyboardController extends EventDispatcher {
	public '@init' = new Event<KeyboardController, [el: KeyboardController['el'], filter: KeyboardController['filter']]>(this);
	public '@destroy' = new Event<KeyboardController, []>(this);
	public '@destroyed' = new Event<KeyboardController, []>(this);

	public keys: Map<string, Key> = new Map();
	public pressed: Set<string> = new Set();

	public '@keydown' = new Event<KeyboardController, [key: Key, e: KeyboardEvent]>(this);
	public '@keyup' = new Event<KeyboardController, [key: Key, e: KeyboardEvent]>(this);
	public '@focusloss' = new Event<KeyboardController, [e: globalThis.Event]>(this);

	public el: HTMLElement | Window | null = null;
	public filter: (el: KeyboardEvent) => boolean = () => true;

	public init(
		el: NonNullable<KeyboardController['el']>,
		filter: KeyboardController['filter'] = this.filter,
	): this {
		if(this.el) return this;
		this.el = el;

		this.el.addEventListener('keydown', this._onKeyDown as EventListener, { passive: true });
		this.el.addEventListener('keyup', this._onKeyUp as EventListener, { passive: true });
		this.el.addEventListener('blur', this._onFocusLoss as EventListener, { passive: true });
		document.addEventListener('visibilitychange', this._onFocusLoss, {passive: true});
		this['@init'].emit(el, filter);
		return this;
	}

	public destroy(): this {
		if(!this.el) return this;
		this['@destroy'].emit();

		this.el.removeEventListener('keydown', this._onKeyDown as EventListener);
		this.el.removeEventListener('keyup', this._onKeyUp as EventListener);
		this.el.removeEventListener('blur', this._onFocusLoss as EventListener);
		document.removeEventListener('visibilitychange', this._onFocusLoss);
		for(const key of this.keys.values()) {
			key.destroy();
		}
		this.el = null;
		this['@destroyed'].emit();
		return this;
	}

	protected _onKeyDown = (e: KeyboardEvent) => {
		if(!this.el || !this.filter(e) || e.repeat) return;
		let key = this.keys.get(e.code);
		if(!key) {
			key = new Key(e.code);
			this.keys.set(e.code, key);
		}
		key.fD = true;
		key.fP = true;
		key.downTime = 0;
		this.pressed.add(e.code);
		this['@keydown'].emit(key, e);
	};

	protected _onKeyUp = (e: KeyboardEvent) => {
		if(!this.el || !this.filter(e) || e.repeat) return;
		let key = this.keys.get(e.code);
		if(!key) {
			key = new Key(e.code);
			this.keys.set(e.code, key);
		}
		key.fD = false;
		key.fP = false;
		key.fU = true;
		key.downTime = 0;
		this.pressed.delete(e.code);
		this['@keyup'].emit(key, e);
	};

	protected _onFocusLoss = (e: globalThis.Event) => {
		if(e.type === 'visibilitychange' && document.visibilityState === 'visible') return;
		for(const key of this.keys.values()) {
			if(key.isDown()) {
				key.fD = false;
				key.fP = false;
				key.fU = true;
				key.downTime = 0;
				this.pressed.delete(key.code);
			}
		}
		this['@focusloss'].emit(e);
	};

	public isDown() { return this.keys.values().some(i => i.isDown()); }
	public isPress() { return this.keys.values().some(i => i.isPress()); }
	public isUp() { return this.keys.values().some(i => i.isUp()); }

	public nullify(dt: number) {
		for(const val of this.keys.values()) {
			val.nullify(dt);
		}
	}

	public override get [Symbol.toStringTag]() { return 'KeyboardController'; }
}

export class Key extends EventDispatcher {
	public code: string;
	/** flag down */
	public fD: boolean = false;
	/** flag press */
	public fP: boolean = false;
	/** flag up */
	public fU: boolean = false;
	public downTime: number = 0;

	constructor(code: string) {
		super();
		this.code = code;
	}

	public isDown() { return this.fD; }
	public isPress() { return this.fP; }
	public isUp() { return this.fU; }

	public nullify(dt: number) {
		if(this.fD) {
			this.downTime += dt;
		}
		this.fP = false;
		this.fU = false;
	}

	public destroy() {}
	public override get [Symbol.toStringTag]() { return 'Key'; }
}
