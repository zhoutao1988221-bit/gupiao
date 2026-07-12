 import type { SkillCreateRequest, SkillDetail, SkillUpdateRequest } from '../../types/strategies';

 export const CATEGORY_OPTIONS = [
   { value: 'trend', label: 'trend' },
   { value: 'pattern', label: 'pattern' },
   { value: 'reversal', label: 'reversal' },
   { value: 'framework', label: 'framework' },
 ];

 export interface SkillFormState {
   name: string;
   displayName: string;
   description: string;
   instructions: string;
   category: string;
   coreRules: string;
   requiredTools: string;
   aliases: string;
   defaultActive: boolean;
   defaultRouter: boolean;
   defaultPriority: number;
   marketRegimes: string;
 }

 export const EMPTY_SKILL_FORM: SkillFormState = {
   name: '',
   displayName: '',
   description: '',
   instructions: '',
   category: 'trend',
   coreRules: '',
   requiredTools: '',
   aliases: '',
   defaultActive: false,
   defaultRouter: false,
   defaultPriority: 100,
   marketRegimes: '',
 };

 export function buildFormFromSkill(skill: SkillDetail): SkillFormState {
   return {
     name: skill.name,
     displayName: skill.displayName,
     description: skill.description,
     instructions: skill.instructions,
     category: skill.category || 'trend',
     coreRules: skill.coreRules.join(', '),
     requiredTools: skill.requiredTools.join(', '),
     aliases: skill.aliases.join(', '),
     defaultActive: skill.defaultActive,
     defaultRouter: skill.defaultRouter,
     defaultPriority: skill.defaultPriority,
     marketRegimes: skill.marketRegimes.join(', '),
   };
 }

 function parseList(value: string): string[] {
   return value.split(',').map((s) => s.trim()).filter(Boolean);
 }

 function parseNumList(value: string): number[] {
   return value.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !isNaN(n));
 }

 export function formToCreatePayload(form: SkillFormState): SkillCreateRequest {
   return {
     name: form.name.trim(),
     displayName: form.displayName.trim(),
     description: form.description.trim(),
     instructions: form.instructions.trim(),
     category: form.category,
     coreRules: parseNumList(form.coreRules),
     requiredTools: parseList(form.requiredTools),
     aliases: parseList(form.aliases),
     defaultActive: form.defaultActive,
     defaultRouter: form.defaultRouter,
     defaultPriority: form.defaultPriority,
     marketRegimes: parseList(form.marketRegimes),
   };
 }

 export function formToUpdatePayload(form: SkillFormState): SkillUpdateRequest {
   return {
     displayName: form.displayName.trim(),
     description: form.description.trim(),
     instructions: form.instructions.trim(),
     category: form.category,
     coreRules: parseNumList(form.coreRules),
     requiredTools: parseList(form.requiredTools),
     aliases: parseList(form.aliases),
     defaultActive: form.defaultActive,
     defaultRouter: form.defaultRouter,
     defaultPriority: form.defaultPriority,
     marketRegimes: parseList(form.marketRegimes),
   };
 }
