interface ToastProps {
  message: string
  visible: boolean
  variant?: 'neutral' | 'success' | 'error'
}

export function Toast({ message, visible, variant = 'neutral' }: ToastProps) {
  if (!visible) {
    return null
  }

  const styles =
    variant === 'success'
      ? 'bg-green-700 text-white'
      : variant === 'error'
        ? 'bg-red-600 text-white'
        : 'bg-gray-900 text-white'

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 rounded-md px-4 py-2 text-sm font-medium shadow-lg ${styles}`}
    >
      {message}
    </div>
  )
}
