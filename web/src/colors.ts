/*
  Classes semânticas compartilhadas pelos componentes.
  Só tokens (ver src/css/_theme.css): papel quente + accent "aço".
  Tags são neutras por padrão; cor só para exceção (success/danger/warning)
  e accent para "info" (categoria/tipo).
*/

export const gradientBgBase = 'bg-linear-to-tr'
export const gradientBgDark = `${gradientBgBase} from-zinc-800 via-zinc-950 to-zinc-900`
export const gradientBgSlateBlue = `${gradientBgBase} from-paper via-paper-2 to-accent-soft`
/* Gradientes legados do template: a identidade agora é única (papel + aço). */
export const gradientBgPurplePink = gradientBgSlateBlue
export const gradientBgPinkRed = gradientBgSlateBlue

export const colorsBgLight = {
  white: 'bg-card text-ink',
  light: 'bg-card text-ink',
  contrast: 'bg-accent text-accent-ink',
  success: 'border-ok/30 bg-ok-soft text-ok',
  danger: 'border-bad/25 bg-bad-soft text-bad',
  warning: 'border-warn/25 bg-warn-soft text-warn',
  info: 'border-accent-border bg-accent-soft text-accent',
}

export const colorsText = {
  white: 'text-ink',
  light: 'text-ink-soft',
  contrast: 'text-ink',
  success: 'text-ok',
  danger: 'text-bad',
  warning: 'text-warn',
  info: 'text-accent',
}

export const colorsOutline = {
  white: [colorsText.white, 'border-line'],
  light: [colorsText.light, 'border-line'],
  contrast: [colorsText.contrast, 'border-line-strong'],
  success: [colorsText.success, 'border-ok/40'],
  danger: [colorsText.danger, 'border-bad/35'],
  warning: [colorsText.warning, 'border-warn/35'],
  info: [colorsText.info, 'border-accent-border'],
}

type ButtonColor =
  | 'white'
  | 'whiteDark'
  | 'lightDark'
  | 'contrast'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'

const buttonColorKeys: Record<ButtonColor, true> = {
  white: true,
  whiteDark: true,
  lightDark: true,
  contrast: true,
  success: true,
  danger: true,
  warning: true,
  info: true,
}

const isButtonColor = (value: string): value is ButtonColor =>
  Object.prototype.hasOwnProperty.call(buttonColorKeys, value)

export const getButtonColor = (
  color: ButtonColor | string,
  isOutlined: boolean,
  hasHover: boolean,
  isActive = false,
): string | string[] => {
  const colors: {
    ring: Record<ButtonColor, string>
    active: Record<ButtonColor, string>
    bg: Record<ButtonColor, string>
    bgHover: Record<ButtonColor, string>
    borders: Record<ButtonColor, string>
    text: Record<ButtonColor, string>
    outlineHover: Record<ButtonColor, string>
  } = {
    ring: {
      white: 'ring-accent/20',
      whiteDark: 'ring-accent/20',
      lightDark: 'ring-accent/20',
      contrast: 'ring-accent/25',
      success: 'ring-ok/25',
      danger: 'ring-bad/25',
      warning: 'ring-warn/25',
      info: 'ring-accent/25',
    },
    active: {
      white: 'bg-paper-2',
      whiteDark: 'bg-paper-2',
      lightDark: 'bg-paper-2',
      contrast: 'bg-accent-strong',
      success: 'bg-ok/90',
      danger: 'bg-bad/90',
      warning: 'bg-warn/90',
      info: 'bg-accent-strong',
    },
    bg: {
      white: 'border-line bg-card text-ink',
      whiteDark: 'border-line bg-card text-ink',
      lightDark: 'border-line bg-card text-ink',
      contrast: 'border-accent bg-accent text-accent-ink',
      success: 'border-ok bg-ok text-accent-ink',
      danger: 'border-bad bg-bad text-accent-ink',
      warning: 'border-warn bg-warn text-accent-ink',
      info: 'border-accent bg-accent text-accent-ink',
    },
    bgHover: {
      white: 'hover:border-line-strong hover:bg-paper-2',
      whiteDark: 'hover:border-line-strong hover:bg-paper-2',
      lightDark: 'hover:border-line-strong hover:bg-paper-2',
      contrast: 'hover:border-accent-strong hover:bg-accent-strong',
      success: 'hover:border-ok/90 hover:bg-ok/90',
      danger: 'hover:border-bad/90 hover:bg-bad/90',
      warning: 'hover:border-warn/90 hover:bg-warn/90',
      info: 'hover:border-accent-strong hover:bg-accent-strong',
    },
    borders: {
      white: 'border-line',
      whiteDark: 'border-line',
      lightDark: 'border-line',
      contrast: 'border-accent',
      success: 'border-ok',
      danger: 'border-bad',
      warning: 'border-warn',
      info: 'border-accent',
    },
    text: {
      white: 'text-ink',
      whiteDark: 'text-ink',
      lightDark: 'text-ink-soft',
      contrast: 'text-accent',
      success: 'text-ok',
      danger: 'text-bad',
      warning: 'text-warn',
      info: 'text-accent',
    },
    outlineHover: {
      white: 'hover:bg-paper-2',
      whiteDark: 'hover:bg-paper-2',
      lightDark: 'hover:bg-paper-2',
      contrast: 'hover:bg-accent hover:text-accent-ink',
      success: 'hover:bg-ok hover:text-accent-ink',
      danger: 'hover:bg-bad hover:text-accent-ink',
      warning: 'hover:bg-warn hover:text-accent-ink',
      info: 'hover:bg-accent hover:text-accent-ink',
    },
  }

  if (!isButtonColor(color)) {
    return color
  }

  const themeColor = color
  const isOutlinedProcessed = isOutlined && ['white', 'whiteDark', 'lightDark'].indexOf(color) < 0
  const base: string[] = [colors.borders[themeColor], colors.ring[themeColor]]

  if (isActive) {
    base.push(colors.active[themeColor])
  } else {
    base.push(isOutlinedProcessed ? colors.text[themeColor] : colors.bg[themeColor])
  }

  if (hasHover) {
    base.push(isOutlinedProcessed ? colors.outlineHover[themeColor] : colors.bgHover[themeColor])
  }

  return base
}
