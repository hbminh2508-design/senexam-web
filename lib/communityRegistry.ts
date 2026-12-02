export interface CommunityModuleDef {
  key: string
  name: string
  shortDesc: string
  route: string
  myRoute: string
  iconName: 'shirt'
  isEnabled: boolean
  adminAdapterKey: string
}

export {
  COMMUNITY_MODULES,
  COMMUNITY_ADMIN_EMAILS,
  isCommunityAdminEmail,
  getEnabledCommunityModules,
  getCommunityModuleByKey,
} from './communityRegistry.mjs'
