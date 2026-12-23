import { Event, EventDispatcher } from './events.js';
import { type Parameters } from './helpers.js';
import { Scene } from './Scene.js';
import { System } from './System.js';


export type TComponent = new (...args: any) => Component;
export interface IComponentOwner {}

export class Component extends EventDispatcher {
	protected _owner: IComponentOwner | null = null;
	public get owner() { return this._owner!; }

	public '@init' = new Event<Component, []>(this);
	public '@destroy' = new Event<Component, []>(this);
	public '@destroyed' = new Event<Component, []>(this);

	private _isInited: boolean = false;
	private _isDestroyed: boolean = false;

	public get isInited(): boolean { return this._isInited; }
	public get isDestroyed(): boolean { return this._isDestroyed; }

	/** @virtual */
	protected _init(): void {}
	/** @virtual */
	protected _destroy(): void {}


	public init(): boolean {
		if(this._isInited) return false;

		this._init();
		this['@init'].emit();

		this._isInited = true;
		this._isDestroyed = false;

		return true;
	}

	public destroy(): boolean {
		if(!this._isInited || this._isDestroyed) return false;

		this['@destroy'].emit();
		this._destroy();

		this._isDestroyed = true;
		this._isInited = false;

		this['@destroyed'].await_emit();

		this.events_off(true);

		return true;
	}


	public static components = new Map<TComponent, WeakMap<IComponentOwner, Component>>();

	public static create<T extends TComponent>(owner: IComponentOwner, TComponent: T, ...args: Parameters<T>): InstanceType<T> {
		const c = new TComponent(args);
		c._owner = owner;

		let components = Component.components.get(TComponent);
		if(!components) {
			components = new WeakMap<IComponentOwner, Component>;
			Component.components.set(TComponent, components);
		}

		components.set(owner, c);

		return c as InstanceType<T>;
	}

	public static delete(owner: IComponentOwner, component: TComponent): void {
		Component.components.get(component)!.get(owner)!.destroy();
		Component.components.get(component)!.delete(owner);
	}

	public static get<T extends TComponent>(owner: IComponentOwner, component: T): InstanceType<T> | undefined {
		return Component.components.get(component)?.get(owner) as InstanceType<T>;
	}

	public static getComponentsOfEntity(owner: IComponentOwner): Component[] {
		return [...this.components.values().map(it => it.get(owner)!).filter(Boolean)!];
	}
}


export class A extends Component {
	constructor(p: { a: 3 }) { super(); }
}

Component.create({}, A, { a: 3 });


export class ComponentsSystem extends System<Scene> {
	constructor() {
		super(Scene);

		const init = function(this: Scene) {
			Component.getComponentsOfEntity(this).forEach(it => it.init());
		};

		const destroy = function(this: Scene) {
			Component.getComponentsOfEntity(this).forEach(it => it.destroy());
		};

		this['@add'].on(item => {
			item.on('init', init);
			item.on('destroy', destroy);
		});

		this['@removing'].on(item => {
			item.off('init', init);
			item.off('destroy', destroy);
		});
	}
}






export class Door extends EventDispatcher {
	public '@state' = new Event<Door, [isOpen: boolean, isLock: boolean]>(this);

	constructor(
		protected isLock: boolean = false,
		protected isOpen: boolean = false
	) { super(); }

	public open(this: Door, isOpen: boolean = true): boolean {
		if(isOpen) {
			if(this.isOpen) return true;
			if(this.isLock) return false;
			this.isOpen = true;
			this.emit('state', this.isOpen, this.isLock);
			return true;
		} else {
			if(!this.isOpen) return true;
			this.isOpen = false;
			this.emit('state', this.isOpen, this.isLock);
			return true;
		}
	}

	public close(): boolean { return this.open(false); }

	public lock(this: Door, isLock: boolean = true): boolean {
		if(isLock) {
			if(this.isLock) return true;
			if(this.isOpen) return false;
			this.isLock = true;
			this.emit('state', this.isOpen, this.isLock);
			return true;
		} else {
			if(!this.isLock) return true;
			this.isLock = false;
			this.emit('state', this.isOpen, this.isLock);
			return true;
		}
	}

	public unlock(): boolean { return this.lock(false); }
}


const door = new Door();

door.open();   // true
door.lock();   // false
door.close();  // true
door.lock();   // true
door.open();   // false
door.unlock(); // true
door.open();   // true
