import { feedCopy } from '../i18n/feed';

const copy = feedCopy.formulation;

/** A stock item as a mix ingredient, with the backend's share (never one worked out from stock). */
export function mapInventoryItemToRecipeIngredient(item = {}) {
  const numericItemId = Number(item.id ?? item.ingredient_id ?? item.ingredientId ?? item.item_id ?? item.itemId);
  const ingredientId = Number.isFinite(numericItemId) && numericItemId > 0 ? numericItemId : null;
  const rawPercentage = Number(
    item.inclusion_percentage
    ?? item.inclusionPercent
    ?? item.inclusionPercentage
    ?? item.default_share_percent
    ?? item.defaultSharePercent
    ?? item.default_percentage
    ?? item.defaultPercentage
    ?? item.percentage
    ?? 0
  );

  // Backend is the single source of truth for default/share percentages.
  // Frontend must never derive percentages from stock quantities.
  const percentage = Number.isFinite(rawPercentage) && rawPercentage > 0 ? rawPercentage : 0;

  return {
    id: String(item.id ?? item.sku ?? item.name), // Keep string ID for local React keys/display
    ingredientId,
    ingredient_id: ingredientId,
    inventory_item_id: ingredientId,
    name: item.name ?? item.sku ?? copy.unknownIngredient,
    percentage,
    proteinContent: Number(item.protein_grams_per_kg ?? item.proteinContent ?? 0) / 10,
    pricePerKg: Number(item.cost_per_kg ?? item.costPerKg ?? 0),
    availableStock: Number(item.currentStock ?? item.current_qty ?? item.stock?.value ?? 0),
    stockUnit: item.unit ?? item.stock?.unit ?? 'kg',
  };
}
