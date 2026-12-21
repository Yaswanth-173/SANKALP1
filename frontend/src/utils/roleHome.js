// Where each role lands right after login/verification.
const ROLE_HOME = {
  customer: '/dashboard',
  supervisor: '/supervisor',
  contractor: '/contractor',
  supplier: '/supplier',
  admin: '/admin',
}

export function roleHome(role) {
  return ROLE_HOME[role] || '/dashboard'
}
