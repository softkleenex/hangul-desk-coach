/**
 * HangulDeskCoachStrokeRenderer.ts
 * Owns: runtime MeshBuilder visuals under the LetterBox SceneObject - the box outline,
 *   the faint ghost letter, one ribbon per stroke and one start dot per stroke - plus the
 *   stroke-growth animation timing.
 * Expects: to sit on the authored LetterBox (identity rotation, scale 1, flat on a +Y sheet);
 *   an Unlit `lineMaterial` (optional - without it, timing and callbacks still run, no visuals).
 *   Main calls the public API only from its OnStartEvent or later.
 * Must not: own app state (current letter / stroke index), call into sibling components,
 *   or touch any SceneObject other than its own children.
 */
import { LETTER_BOX, Y_LAYERS, normToLetterBoxLocal } from "./HangulDeskCoachSceneContracts";

const OUTLINE_COLOR = new vec4(0.8, 0.78, 0.72, 1);
const OUTLINE_WIDTH_CM = 0.12;
const START_DOT_RADIUS_CM = 0.45;
const START_DOT_SEGMENTS = 12;
const JOINT_SEGMENTS = 10;

interface Ribbon {
    points: number[][]; // [u, v] normalized
    so: SceneObject | null;
    rmv: RenderMeshVisual | null;
    mat: Material | null;
    dotSo: SceneObject | null;
}

/** Accumulates a flat (XZ-plane, +Y facing) triangle mesh. */
class FlatMesh {
    pos: number[] = [];
    idx: number[] = [];

    private vert(p: vec3): number {
        this.pos.push(p.x, p.y, p.z, 0, 1, 0, 0, 0);
        return this.pos.length / 8 - 1;
    }

    tri(a: vec3, b: vec3, c: vec3): void {
        const ny = b.sub(a).cross(c.sub(a)).y;
        if (Math.abs(ny) < 1e-9) return;
        const ia = this.vert(a);
        const ib = this.vert(b);
        const ic = this.vert(c);
        if (ny > 0) this.idx.push(ia, ib, ic);
        else this.idx.push(ia, ic, ib);
    }

    disc(center: vec3, radius: number, segments: number): void {
        for (let s = 0; s < segments; s++) {
            const a0 = (s / segments) * Math.PI * 2;
            const a1 = ((s + 1) / segments) * Math.PI * 2;
            this.tri(
                center,
                new vec3(center.x + Math.cos(a0) * radius, center.y, center.z + Math.sin(a0) * radius),
                new vec3(center.x + Math.cos(a1) * radius, center.y, center.z + Math.sin(a1) * radius)
            );
        }
    }

    /** Flat ribbon through `pts` with a disc at every vertex to fill joints and caps. */
    polyline(pts: vec3[], width: number): void {
        const half = width * 0.5;
        for (let k = 0; k + 1 < pts.length; k++) {
            const a = pts[k];
            const b = pts[k + 1];
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const len = Math.sqrt(dx * dx + dz * dz);
            if (len < 1e-6) continue;
            const off = new vec3((-dz / len) * half, 0, (dx / len) * half);
            const a0 = a.add(off), a1 = a.sub(off), b0 = b.add(off), b1 = b.sub(off);
            this.tri(a0, a1, b1);
            this.tri(a0, b1, b0);
        }
        for (let k = 0; k < pts.length; k++) this.disc(pts[k], half, JOINT_SEGMENTS);
    }

    toRenderMesh(): RenderMesh {
        const mb = new MeshBuilder([
            { name: "position", components: 3 },
            { name: "normal", components: 3 },
            { name: "texture0", components: 2 },
        ]);
        mb.topology = MeshTopology.Triangles;
        mb.indexType = MeshIndexType.UInt16;
        if (this.idx.length > 0) {
            mb.appendVerticesInterleaved(this.pos);
            mb.appendIndices(this.idx);
        }
        mb.updateMesh();
        return mb.getMesh();
    }
}

@component
export class HangulDeskCoachStrokeRenderer extends BaseScriptComponent {
    @input @allowUndefined lineMaterial: Material;
    @input @widget(new ColorWidget()) ghostColor: vec4 = new vec4(0.55, 0.55, 0.55, 1);
    @input @widget(new ColorWidget()) guideColor: vec4 = new vec4(0.35, 0.7, 0.8, 1);
    @input @widget(new ColorWidget()) activeColor: vec4 = new vec4(0.5, 0.95, 1, 1);
    @input @widget(new ColorWidget()) startDotColor: vec4 = new vec4(1, 0.8, 0.4, 1);
    @input @widget(new SliderWidget(0.15, 1, 0.01)) lineWidthCm: number = 0.35;
    @input @widget(new SliderWidget(0.3, 1.5, 0.01)) ghostWidthCm: number = 0.9;

    private tr: Transform;
    private hasVisuals = false;
    private ghostSo: SceneObject | null = null;
    private ribbons: Ribbon[] = [];

    private animating = false;
    private animIndex = -1;
    private animElapsed = 0;
    private animDuration = 0;
    private animOnDone: (() => void) | null = null;

    onAwake(): void {
        this.tr = this.getTransform();
        this.hasVisuals = !!this.lineMaterial;
        if (!this.hasVisuals) {
            print("[HangulDeskCoachStrokeRenderer] ERROR: lineMaterial is not wired - stroke visuals are skipped (timing still runs).");
        } else {
            this.buildOutline();
        }
        this.createEvent("UpdateEvent").bind(() => this.onUpdate());
    }

    // ---------- public API ----------

    loadLetter(strokes: number[][][]): void {
        this.cancelAnimation();
        if (this.ghostSo) this.ghostSo.destroy();
        this.ghostSo = null;
        for (const r of this.ribbons) {
            if (r.so) r.so.destroy();
            if (r.dotSo) r.dotSo.destroy();
        }
        this.ribbons = [];
        const list = strokes || [];

        if (this.hasVisuals) {
            const ghost = new FlatMesh();
            for (const s of list) ghost.polyline(this.toLocal(s, Y_LAYERS.ghost), this.ghostWidthCm);
            this.ghostSo = this.makeVisual("Ghost", ghost, this.ghostColor).so;
        }

        for (let i = 0; i < list.length; i++) {
            const r: Ribbon = { points: list[i] || [], so: null, rmv: null, mat: null, dotSo: null };
            if (this.hasVisuals) {
                const v = this.makeVisual("Ribbon_" + i, new FlatMesh(), this.activeColor);
                r.so = v.so; r.rmv = v.rmv; r.mat = v.mat;
                r.so.enabled = false;
                const dot = new FlatMesh();
                if (r.points.length > 0) {
                    dot.disc(normToLetterBoxLocal(r.points[0][0], r.points[0][1], Y_LAYERS.dots),
                        START_DOT_RADIUS_CM, START_DOT_SEGMENTS);
                }
                r.dotSo = this.makeVisual("StartDot_" + i, dot, this.startDotColor).so;
                r.dotSo.enabled = false;
            }
            this.ribbons.push(r);
        }
    }

    animateStroke(i: number, durationSec: number, onDone: () => void): void {
        this.cancelAnimation();
        this.animating = true;
        this.animElapsed = 0;
        this.animDuration = durationSec;
        this.animOnDone = onDone;
        if (!this.isValidIndex(i)) {
            this.animIndex = -1;
            return;
        }
        this.animIndex = i;
        const r = this.ribbons[i];
        if (r.dotSo) r.dotSo.enabled = true;
        if (r.so) r.so.enabled = true;
        this.setRibbonColor(r, this.activeColor);
        this.rebuildRibbon(r, 0, this.lineWidthCm, Y_LAYERS.active);
    }

    setActive(i: number): void {
        for (let j = 0; j < this.ribbons.length; j++) {
            const r = this.ribbons[j];
            if (j === i) {
                if (r.so) r.so.enabled = true;
                this.setRibbonColor(r, this.activeColor);
                this.rebuildRibbon(r, 1, this.lineWidthCm, Y_LAYERS.active);
            } else if ((i < 0 || j < i) && r.so && r.so.enabled) {
                this.setRibbonColor(r, this.guideColor);
                this.rebuildRibbon(r, 1, this.lineWidthCm * 0.6, Y_LAYERS.guides);
            }
        }
    }

    clearGuides(): void {
        this.cancelAnimation();
        for (const r of this.ribbons) {
            if (r.so) r.so.enabled = false;
            if (r.dotSo) r.dotSo.enabled = false;
        }
    }

    cancelAnimation(): void {
        if (!this.animating) return;
        const r = this.isValidIndex(this.animIndex) ? this.ribbons[this.animIndex] : null;
        if (r && r.so) r.so.enabled = false;
        this.animating = false;
        this.animIndex = -1;
        this.animOnDone = null;
    }

    isAnimating(): boolean {
        return this.animating;
    }

    getStartDotWorldPos(i: number): vec3 {
        if (!this.isValidIndex(i) || this.ribbons[i].points.length === 0) {
            return this.tr.getWorldPosition();
        }
        const p = this.ribbons[i].points[0];
        return this.tr.getWorldTransform().multiplyPoint(normToLetterBoxLocal(p[0], p[1], Y_LAYERS.dots));
    }

    // ---------- internals ----------

    private onUpdate(): void {
        if (!this.animating) return;
        this.animElapsed += getDeltaTime();
        const t = this.animDuration <= 0 ? 1 : Math.min(1, this.animElapsed / this.animDuration);
        if (this.isValidIndex(this.animIndex)) {
            const eased = t * t * (3 - 2 * t);
            this.rebuildRibbon(this.ribbons[this.animIndex], t >= 1 ? 1 : eased, this.lineWidthCm, Y_LAYERS.active);
        }
        if (t >= 1) {
            const cb = this.animOnDone;
            this.animating = false;
            this.animIndex = -1;
            this.animOnDone = null;
            if (cb) cb();
        }
    }

    private isValidIndex(i: number): boolean {
        return typeof i === "number" && i >= 0 && i < this.ribbons.length && Math.floor(i) === i;
    }

    private toLocal(points: number[][], layerY: number): vec3[] {
        const out: vec3[] = [];
        for (const p of points || []) out.push(normToLetterBoxLocal(p[0], p[1], layerY));
        return out;
    }

    /** Points of the stroke truncated at `fraction` of its arc length. */
    private partial(pts: vec3[], fraction: number): vec3[] {
        if (fraction >= 1 || pts.length < 2) return pts;
        let total = 0;
        for (let k = 0; k + 1 < pts.length; k++) total += pts[k].distance(pts[k + 1]);
        let remaining = Math.max(0, fraction) * total;
        const out: vec3[] = [pts[0]];
        for (let k = 0; k + 1 < pts.length; k++) {
            const seg = pts[k].distance(pts[k + 1]);
            if (remaining >= seg) {
                out.push(pts[k + 1]);
                remaining -= seg;
            } else {
                if (seg > 1e-6 && remaining > 1e-6) out.push(vec3.lerp(pts[k], pts[k + 1], remaining / seg));
                break;
            }
        }
        return out;
    }

    private rebuildRibbon(r: Ribbon, fraction: number, width: number, layerY: number): void {
        if (!r.rmv) return;
        const m = new FlatMesh();
        m.polyline(this.partial(this.toLocal(r.points, layerY), fraction), width);
        if (m.idx.length === 0) return;
        r.rmv.mesh = m.toRenderMesh();
    }

    private setRibbonColor(r: Ribbon, c: vec4): void {
        if (r.mat) r.mat.mainPass.baseColor = c;
    }

    private buildOutline(): void {
        const h = LETTER_BOX.sizeCm * 0.5;
        const y = Y_LAYERS.ghost - LETTER_BOX.worldY;
        const m = new FlatMesh();
        m.polyline([
            new vec3(-h, y, -h), new vec3(h, y, -h), new vec3(h, y, h), new vec3(-h, y, h), new vec3(-h, y, -h),
        ], OUTLINE_WIDTH_CM);
        this.makeVisual("Outline", m, OUTLINE_COLOR);
    }

    private makeVisual(name: string, mesh: FlatMesh, color: vec4): { so: SceneObject; rmv: RenderMeshVisual; mat: Material } {
        const so = global.scene.createSceneObject(name);
        so.setParent(this.getSceneObject());
        const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
        const mat = this.lineMaterial.clone();
        mat.mainPass.baseColor = color;
        try {
            mat.mainPass.twoSided = true;
        } catch (e) {
            // some materials expose twoSided as read-only; geometry already faces +Y
        }
        rmv.mainMaterial = mat;
        if (mesh.idx.length > 0) rmv.mesh = mesh.toRenderMesh();
        return { so, rmv, mat };
    }
}
