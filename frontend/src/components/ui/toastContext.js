import { createContext } from 'react'

/** @type {React.Context<null | { toast: (toast: ToastInput) => string, dismiss: (id: string) => void }>} */
export const ToastContext = createContext(null)

/**
 * @typedef {object} ToastInput
 * @property {string} title
 * @property {string} [description]
 * @property {'success' | 'danger' | 'warning' | 'info'} [tone]
 * @property {number} [duration] ms before it closes by itself (0 = stays)
 */
