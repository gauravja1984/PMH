export interface DocEntry { name: string; title: string; group: 'Product' | 'Architecture' | 'Data & API' | 'Engines' | 'Delivery'; }

export const DOC_CATALOG: readonly DocEntry[] = [
  { name: 'README', title: 'Readme', group: 'Product' },
  { name: 'PRODUCT_REQUIREMENTS', title: 'Product requirements', group: 'Product' },
  { name: 'SOLUTION_ARCHITECTURE', title: 'Solution architecture', group: 'Architecture' },
  { name: 'ARCHITECTURE_DECISIONS', title: 'Architecture decisions', group: 'Architecture' },
  { name: 'MICRO_FRONTEND_GUIDE', title: 'Micro-frontend guide', group: 'Architecture' },
  { name: 'SECURITY_DESIGN', title: 'Security design', group: 'Architecture' },
  { name: 'ENTRA_SSO_SETUP', title: 'Entra SSO administrator setup', group: 'Architecture' },
  { name: 'DATABASE_DESIGN', title: 'Database design', group: 'Data & API' },
  { name: 'ENTITY_RELATIONSHIP_DIAGRAM', title: 'Entity relationship diagram', group: 'Data & API' },
  { name: 'API_SPECIFICATION', title: 'API specification', group: 'Data & API' },
  { name: 'API_INTEGRATION_GUIDE', title: 'API integration guide', group: 'Data & API' },
  { name: 'RULE_ENGINE_DESIGN', title: 'Rule engine design', group: 'Engines' },
  { name: 'DOCUMENT_RULES_SPECIFICATION', title: 'Document rules specification', group: 'Engines' },
  { name: 'COVENANT_ENGINE_SPECIFICATION', title: 'Covenant engine specification', group: 'Engines' },
  { name: 'DEVELOPMENT_PLAN', title: 'Development plan', group: 'Delivery' },
  { name: 'DEVELOPMENT_STATUS', title: 'Development status', group: 'Delivery' },
  { name: 'TESTING_STRATEGY', title: 'Testing strategy', group: 'Delivery' },
  { name: 'DEPLOYMENT_GUIDE', title: 'Deployment guide', group: 'Delivery' },
  { name: 'KNOWN_ISSUES', title: 'Known issues', group: 'Delivery' },
  { name: 'CHANGELOG', title: 'Changelog', group: 'Delivery' },
];

export const DOC_GROUPS = ['Product', 'Architecture', 'Data & API', 'Engines', 'Delivery'] as const;

export function isKnownDoc(name: string | null | undefined): name is string {
  return !!name && DOC_CATALOG.some((d) => d.name === name);
}
