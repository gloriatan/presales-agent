const eligibility = globalThis.evaluateEligibility;

function getSolutionResult({ content, indexes, customerTypeId, roleGroupId, sceneId, regionId = 'default', mode = 'sales' }) {
  const customer = (content.customers || []).find((item) => item.id === customerTypeId);
  const scene = indexes.scenesById.get(sceneId);
  const roleGroup = (content.role_groups || []).find((item) => item.id === roleGroupId);
  if (!customer || !roleGroup || !scene) return { ok: false, error: '该场景方案正在更新，暂时不能作为正式推荐，请联系内容管理员。', code: 'invalid_input' };
  const sceneEligibility = eligibility({ item: scene, customerTypeId, regionId, mode });
  if (!sceneEligibility.allowed) return { ok: false, error: '该场景方案正在更新，暂时不能作为正式推荐，请联系内容管理员。', reasons: sceneEligibility.reasons, code: sceneEligibility.displayStatus };
  const tiers = {};
  const warnings = [...sceneEligibility.reasons];
  const reviewItems = [];
  for (const tier of ['starter', 'standard', 'scale']) {
    const recipe = indexes.recipesById.get(scene.recipe_ids?.[tier]);
    if (!recipe || recipe.scene_id !== scene.id || !recipe.customer_type_ids.includes(customerTypeId)) {
      return { ok: false, error: '该场景方案正在更新，暂时不能作为正式推荐，请联系内容管理员。', code: 'missing_recipe' };
    }
    const recipeEligibility = eligibility({ item: recipe, customerTypeId, regionId, mode });
    if (!recipeEligibility.allowed) return { ok: false, error: '该场景方案正在更新，暂时不能作为正式推荐，请联系内容管理员。', reasons: recipeEligibility.reasons, code: recipeEligibility.displayStatus };
    if (recipeEligibility.requiresExpertReview) reviewItems.push(recipe.id);
    warnings.push(...recipeEligibility.reasons);
    const resolveProduct = (id) => indexes.productsById.get(id);
    const checkProduct = (productId, { strict = true } = {}) => {
      const product = resolveProduct(productId);
      if (!product) return { ok: false, error: '该方案引用的产品资料缺失，暂时不能作为正式推荐。', code: 'missing_product' };
      const productEligibility = eligibility({ item: product, customerTypeId, regionId, mode });
      if (!productEligibility.allowed) {
        if (!strict && productEligibility.displayStatus === 'pending_review') {
          reviewItems.push(product.id);
          warnings.push(...productEligibility.reasons);
          return { ok: true, product, candidate: true, productEligibility };
        }
        return { ok: false, error: '该方案包含尚未通过准入的产品，暂时不能作为正式推荐。', reasons: productEligibility.reasons, code: productEligibility.displayStatus };
      }
      if (productEligibility.requiresExpertReview) reviewItems.push(product.id);
      warnings.push(...productEligibility.reasons);
      return { ok: true, product, candidate: productEligibility.displayStatus !== 'formal', productEligibility };
    };
    const mainProductCheck = checkProduct(recipe.main_product_id);
    if (!mainProductCheck.ok) return mainProductCheck;
    const withProduct = (relation, strict) => {
      const productCheck = checkProduct(relation.product_id, { strict });
      if (!productCheck.ok) return productCheck;
      return { ...relation, product: productCheck.product, candidate: productCheck.candidate };
    };
    const decorateRelations = (relations, strict) => {
      const decorated = [];
      for (const relation of relations || []) {
        const next = withProduct(relation, strict);
        if (!next.product) return next;
        decorated.push(next);
      }
      return decorated;
    };
    const requiredProducts = decorateRelations(recipe.required_products, true);
    const conditionalExtensions = decorateRelations(recipe.conditional_extensions, false);
    const alternatives = decorateRelations(recipe.alternatives, false);
    const invalidRelation = [...requiredProducts, ...conditionalExtensions, ...alternatives].find((item) => item?.ok === false);
    if (invalidRelation) return invalidRelation;
    tiers[tier] = { ...recipe, main_product: mainProductCheck.product, required_products: requiredProducts, conditional_extensions: conditionalExtensions, alternatives };
  }
  const sourceIds = [...new Set([...(scene.source_ids || []), ...Object.values(tiers).flatMap((recipe) => recipe.source_ids || [])])];
  const evidenceIds = [...new Set([...(scene.evidence_ids || []), ...Object.values(tiers).flatMap((recipe) => recipe.evidence_ids || [])])];
  return { ok: true, scene, customer, roleGroup, tiers, roleTalk: indexes.talksBySceneAndRole.get(`${scene.id}:${roleGroupId}`) || null, warnings: [...new Set(warnings)], reviewItems: [...new Set(reviewItems)], sources: sourceIds.map((id) => indexes.sourcesById.get(id)).filter(Boolean), evidence: evidenceIds.map((id) => indexes.evidenceById.get(id)).filter(Boolean), contentVersion: content.meta.content_version, regionId };
}

globalThis.getSolutionResult = getSolutionResult;
