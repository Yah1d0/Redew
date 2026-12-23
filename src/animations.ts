import { EventDispatcher } from 'ver/events';
import { math as Math } from 'ver/helpers';
import { Animation } from 'ver/Animation';


export function* repeat(cb: (dt: number) => unknown, count: number, timeout: number) {
	for(let i = 0; i < count; i++) cb(yield timeout);
}

export function* c(cb: (c: number) => unknown, time: number, step: number, m = (c: number) => c): Animation.Iterator {
	let t = 0;

	cb(0);
	while(t < time) {
		cb(Math.clamp(-1, m(t / time), 1));
		t += yield step;
	}
	cb(1);
}


export const pipe = async (...anims: Animation<[]>[]) => {
	for(const anim of anims) await anim.run();
};


export class AnimationManager extends EventDispatcher {
	public anims: Animation<any>[] = [];

	public reg<T extends Animation<any>>(anim: T): T {
		(anim as Animation<any[]>).on('run', () => this.anims.push(anim));

		(anim as Animation<any[]>).on('reset', () => {
			const l = this.anims.indexOf(anim);
			if(!~l) return;
			this.anims.splice(l, 1);
		});

		return anim;
	}

	public run<const Args extends any[]>(gen: Animation.Generator<Args>, ...args: Args): Animation<Args> {
		const anim = new Animation(gen);
		this.anims.push(anim);

		anim.run(...args).then(() => this.del(gen));

		return anim;
	}

	public del<T extends any[]>(gen: Animation.Generator<T>): void {
		const l = this.anims.findIndex(it => it.generator === gen);
		if(!~l) return;
		this.anims.splice(l, 1);
	}
}
