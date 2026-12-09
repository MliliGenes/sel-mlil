# Construction recipes

| Asset | Composition | Acceptance check |
| --- | --- | --- |
| UI icon | Draw the distinctive contour on a shared grid. Allow half a stroke of clearance around outer endpoints. | Render at 16 and 24 px. Check that narrow gaps remain open. |
| Logo and lockup | Group the symbol separately from the wordmark. Derive the symbol-only export from that group and refit the viewBox. | Overlay both symbols at equal scale and check their contours coincide. |
| Portfolio thumbnail | Choose one concrete project mechanism. Exaggerate its distinguishing shape, use a quieter supporting layer, and reserve any requested text area. | Preview at card width. Cover the caption and check whether the motif still reads. |
| Background decoration | Place motifs near edges and leave the copy region open. For a repeating tile, copy every crossing shape to the opposite edge at exactly one tile width or height. | Preview a 3 × 3 tile or the intended hero crop. |
| Single-color cutout | Make the outer contour and holes subpaths of one closed path with fill-rule="evenodd". | Preview on two backgrounds to confirm that holes are transparent. |

## Example briefs

- Draw a dark 16:9 portfolio thumbnail for TrpMQ. Depict three publishers feeding one queue and a consumer receiving the first message. Keep the lower left clear for an HTML caption. Deliver one standalone SVG.
- Make six paths-only botanical corner ornaments. Use a shared 120 × 120 viewBox, rounded tips, and a transparent background. Export each separately.
- Turn the supplied mark into two SVGs, one symbol-only and one with its wordmark. Preserve the silhouette and internal cutouts.

## Use with another agent

Give the agent this folder and ask it to read SKILL.md before your brief. An agent with chat-only input can follow the instructions pasted from SKILL.md and return XML in a code block. Include the relevant recipe or sample markup in its context when needed.
