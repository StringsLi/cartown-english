export type AccessTier = "free" | "trial" | "member";

export type ContentDomain =
  | "book"
  | "vehicle"
  | "playground"
  | "adventure"
  | "space"
  | "world"
  | "family"
  | "speech"
  | "buddy";

export interface EntitlementDecision {
  allowed: boolean;
  tier: AccessTier;
  reason?: string;
}

export interface EntitlementProvider {
  getTier(): AccessTier;
  checkAccess(domain: ContentDomain, resourceId?: string): EntitlementDecision;
  isFeatureEnabled(flag: string): boolean;
}

const defaultLocalProvider: EntitlementProvider = {
  getTier: () => "free",
  checkAccess: () => ({ allowed: true, tier: "free" }),
  isFeatureEnabled: () => true
};

let activeProvider: EntitlementProvider = defaultLocalProvider;

export function registerEntitlementProvider(provider: EntitlementProvider | null): void {
  activeProvider = provider ?? defaultLocalProvider;
}

export function getCurrentTier(): AccessTier {
  return activeProvider.getTier();
}

export function canAccessContent(domain: ContentDomain, resourceId?: string): EntitlementDecision {
  return activeProvider.checkAccess(domain, resourceId);
}

export function isFeatureEnabled(flag: string): boolean {
  return activeProvider.isFeatureEnabled(flag);
}
