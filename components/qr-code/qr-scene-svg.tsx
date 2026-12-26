"use client"

import { useId, type ComponentProps } from "react"
import { FRAME_FONT, type QrScene, type SceneNode } from "@/lib/qr/scene"

interface QrSceneSvgProps extends Omit<ComponentProps<"svg">, "children"> {
  scene: QrScene
  label?: string
}

function SceneShape({ node, clipId }: { node: SceneNode; clipId: string }) {
  switch (node.kind) {
    case "rect":
      return (
        <rect
          x={node.x}
          y={node.y}
          width={node.width}
          height={node.height}
          rx={node.radius || undefined}
          fill={node.fill}
          fillOpacity={node.opacity < 1 ? node.opacity : undefined}
        />
      )
    case "path":
      return <path fillRule="evenodd" shapeRendering={node.crisp ? "crispEdges" : undefined} fill={node.fill} d={node.d} />
    case "triangle":
      return <polygon points={node.points.map((point) => point.join(",")).join(" ")} fill={node.fill} />
    case "image":
      return (
        <>
          {node.clip ? (
            <clipPath id={clipId}>
              <rect x={node.clip.x} y={node.clip.y} width={node.clip.width} height={node.clip.height} rx={node.clip.radius} />
            </clipPath>
          ) : null}
          <image
            href={node.href}
            x={node.x}
            y={node.y}
            width={node.width}
            height={node.height}
            preserveAspectRatio="none"
            clipPath={node.clip ? `url(#${clipId})` : undefined}
          />
        </>
      )
    case "text":
      return (
        <text x={node.x} y={node.y} fontFamily={FRAME_FONT} fontSize={node.size} fontWeight={700} textAnchor="middle" fill={node.fill}>
          {node.text}
        </text>
      )
  }
}

export function QrSceneSvg({ scene, label, ...props }: QrSceneSvgProps) {
  const id = useId().replace(/[^\w-]/g, "")
  return (
    <svg
      viewBox={`0 0 ${scene.width} ${scene.height}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...props}
    >
      {scene.nodes.map((node, index) => (
        <SceneShape key={index} node={node} clipId={`${id}-${index}`} />
      ))}
    </svg>
  )
}
