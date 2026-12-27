function evaluateEligibility({ item, customerTypeId, regionId = 'default', mode = 'sales' }) {
  const reasons = [];
  const status = item?.approval_status || item?.status || 'pending_review';
  if (!item) return { allowed: false, displayStatus: 'blocked', reasons: ['内容不存在。'], requiresExpertReview: true };
  if (item.visible_to_sales === false && mode !== 'admin') return { allowed: false, displayStatus: 'hidden', reasons: ['该候选场景仅管理员预览。'], requiresExpertReview: true };
  if (status === 'deprecated') return { allowed: false, displayStatus: 'blocked', reasons: ['该内容已废弃，不参与新推荐。'], requiresExpertReview: false };
  if (item.customer_type_ids && !item.customer_type_ids.includes(customerTypeId)) return { allowed: false, displayStatus: 'blocked', reasons: ['该场景不适用于当前客户类型。'], requiresExpertReview: false };
  if (item.applicable_customer_type_ids && !item.applicable_customer_type_ids.includes(customerTypeId)) return { allowed: false, displayStatus: 'blocked', reasons: ['该内容未覆盖当前客户类型。'], requiresExpertReview: false };
  if (item.applicable_region_ids && !item.applicable_region_ids.includes(regionId)) return { allowed: false, displayStatus: 'blocked', reasons: ['当前区域不在该内容已核验范围内。'], requiresExpertReview: true };
  if (status === 'pending_review') return { allowed: mode === 'admin', displayStatus: 'pending_review', reasons: ['待审核内容不能作为普通售前正式主推。'], requiresExpertReview: true };
  if (status === 'review') {
    reasons.push('示例参考内容，待专家确认后方可作为正式主推。');
    return { allowed: true, displayStatus: 'review', reasons, requiresExpertReview: true };
  }
  return { allowed: true, displayStatus: 'formal', reasons, requiresExpertReview: false };
}

globalThis.evaluateEligibility = evaluateEligibility;
