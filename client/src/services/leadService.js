import {
  createLead,
  deleteLead,
  exportLeads,
  getAnalytics,
  getFollowUps,
  getLead,
  getLeads,
  importLeads,
  updateLead,
} from './api.js'

// Lead service keeps lead data operations grouped in one frontend module.    
export const leadService = {
  list: getLeads,
  analytics: getAnalytics,
  followUps: getFollowUps,
  get: getLead,
  create: createLead,
  update: updateLead,
  remove: deleteLead,
  importCsv: importLeads,
  exportCsv: exportLeads,
}
