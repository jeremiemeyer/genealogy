import type { ReactNode } from "react"

function Icon({ children, size = 16 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}
export function CloseIcon() {
  return (
    <Icon>
      <path d="m4 4 8 8m0-8-8 8" />
    </Icon>
  )
}
export function PlusIcon() {
  return (
    <Icon>
      <path d="M8 3.5v9M3.5 8h9" />
    </Icon>
  )
}
export function MinusIcon() {
  return (
    <Icon>
      <path d="M3.5 8h9" />
    </Icon>
  )
}
export function SearchIcon() {
  return (
    <Icon>
      <circle cx="7" cy="7" r="4.25" />
      <path d="m10.5 10.5 3 3" />
    </Icon>
  )
}
export function ChevronIcon() {
  return (
    <Icon>
      <path d="m6 3.5 4.5 4.5L6 12.5" />
    </Icon>
  )
}
export function BackIcon() {
  return (
    <Icon>
      <path d="M10 3.5 5.5 8l4.5 4.5" />
    </Icon>
  )
}
export function ExternalIcon() {
  return (
    <Icon>
      <path d="M6 4h6v6M12 4l-8 8" />
    </Icon>
  )
}
export function InfoIcon() {
  return (
    <Icon>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 7.25v3.5M8 5.1v.05" />
    </Icon>
  )
}
export function FitIcon() {
  return (
    <Icon>
      <path d="M2.5 6V3.5a1 1 0 0 1 1-1H6M10 2.5h2.5a1 1 0 0 1 1 1V6M13.5 10v2.5a1 1 0 0 1-1 1H10M6 13.5H3.5a1 1 0 0 1-1-1V10" />
    </Icon>
  )
}
/** The tree itself, in small: someone in the middle, and a ring of parents. */
function Disc({ ring, y }: { ring: string; y: number }) {
  return (
    <svg width={20} height={20} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d={ring} opacity="0.55" />
      <circle cx="8" cy={y} r="2" />
    </svg>
  )
}
export function HalfDiscIcon() {
  return (
    <Disc
      y={11.6}
      ring="M0.62 11.05A7.4 7.4 0 0 1 7.45 4.22L7.45 8.04A3.6 3.6 0 0 0 4.44 11.05ZM8.55 4.22A7.4 7.4 0 0 1 15.38 11.05L11.56 11.05A3.6 3.6 0 0 0 8.55 8.04Z"
    />
  )
}
export function FullDiscIcon() {
  return (
    <Disc
      y={8}
      ring="M15.38 8.55A7.4 7.4 0 0 1 8.55 15.38L8.55 11.56A3.6 3.6 0 0 0 11.56 8.55ZM7.45 15.38A7.4 7.4 0 0 1 0.62 8.55L4.44 8.55A3.6 3.6 0 0 0 7.45 11.56ZM0.62 7.45A7.4 7.4 0 0 1 7.45 0.62L7.45 4.44A3.6 3.6 0 0 0 4.44 7.45ZM8.55 0.62A7.4 7.4 0 0 1 15.38 7.45L11.56 7.45A3.6 3.6 0 0 0 8.55 4.44Z"
    />
  )
}
export function TargetIcon() {
  return (
    <Icon>
      <circle cx="8" cy="8" r="4.5" />
      <circle cx="8" cy="8" r="1" />
      <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2" />
    </Icon>
  )
}
export function TreeIcon() {
  return (
    <Icon>
      <circle cx="8" cy="3.5" r="1.75" />
      <circle cx="3.75" cy="12.5" r="1.75" />
      <circle cx="12.25" cy="12.5" r="1.75" />
      <path d="M8 5.25V8M3.75 10.75V9a1 1 0 0 1 1-1h6.5a1 1 0 0 1 1 1v1.75" />
    </Icon>
  )
}
export function DocumentIcon() {
  return (
    <Icon>
      <path d="M4 2.5h5.5L12.5 5.5v8H4zM9.25 2.75V5.75h3M6.25 8.5h4M6.25 10.75h4" />
    </Icon>
  )
}
export function PinIcon() {
  return (
    <Icon>
      <path d="M8 14.5s4.5-4.2 4.5-7.75a4.5 4.5 0 1 0-9 0C3.5 10.3 8 14.5 8 14.5Z" />
      <circle cx="8" cy="6.75" r="1.5" />
    </Icon>
  )
}
