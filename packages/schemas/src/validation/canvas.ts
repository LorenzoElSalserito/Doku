import { z } from 'zod';

/**
 * JSON Canvas 1.0 (PRD V2.14, V2.23): a `.canvas` file is checked against this before use. Fields
 * outside the specification are kept (`passthrough`), so a file written by another app survives a
 * save from Doku.
 */

const CoordinateSchema = z.number().finite();
const SizeSchema = z.number().finite().min(0);
const IdSchema = z.string().min(1).max(200);
const ColorSchema = z.string().max(40);
const SideSchema = z.enum(['top', 'right', 'bottom', 'left']);
const EndSchema = z.enum(['none', 'arrow']);

const nodeBase = {
  id: IdSchema,
  x: CoordinateSchema,
  y: CoordinateSchema,
  width: SizeSchema,
  height: SizeSchema,
  color: ColorSchema.optional(),
};

export const CanvasNodeSchema = z.discriminatedUnion('type', [
  z.object({ ...nodeBase, type: z.literal('text'), text: z.string() }).passthrough(),
  z
    .object({ ...nodeBase, type: z.literal('file'), file: z.string().max(4096), subpath: z.string().optional() })
    .passthrough(),
  z.object({ ...nodeBase, type: z.literal('link'), url: z.string().max(8192) }).passthrough(),
  z
    .object({
      ...nodeBase,
      type: z.literal('group'),
      label: z.string().optional(),
      background: z.string().optional(),
      backgroundStyle: z.enum(['cover', 'ratio', 'repeat']).optional(),
    })
    .passthrough(),
]);

export const CanvasEdgeSchema = z
  .object({
    id: IdSchema,
    fromNode: IdSchema,
    fromSide: SideSchema.optional(),
    fromEnd: EndSchema.optional(),
    toNode: IdSchema,
    toSide: SideSchema.optional(),
    toEnd: EndSchema.optional(),
    color: ColorSchema.optional(),
    label: z.string().optional(),
  })
  .passthrough();

/** Both lists may be missing (an empty canvas written by Obsidian is `{}`). */
export const CanvasFileSchema = z
  .object({
    nodes: z.array(CanvasNodeSchema).max(20_000).default([]),
    edges: z.array(CanvasEdgeSchema).max(40_000).default([]),
  })
  .passthrough();
export type CanvasFile = z.infer<typeof CanvasFileSchema>;

/**
 * A canvas file read as written: checked against the schema, then returned
 * with its own key order (only missing lists filled in), so saving it again
 * changes nothing but what was edited. Null when it is not JSON Canvas.
 */
export function readCanvasFile(value: unknown): CanvasFile | null {
  if (!CanvasFileSchema.safeParse(value).success) return null;
  const file = value as Partial<CanvasFile>;
  return { ...file, nodes: file.nodes ?? [], edges: file.edges ?? [] } as CanvasFile;
}
