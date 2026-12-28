/**
 * Recipe Scaling
 * 
 * Allows users to scale recipes by 0.5x, 1x, 2x, or 3x
 * Dynamically updates ingredient quantities and serves count
 */

(function() {
  'use strict';

  // Fraction characters to decimal
  const FRACTIONS = {
    '½': 0.5, '⅓': 1/3, '⅔': 2/3, '¼': 0.25, '¾': 0.75,
    '⅛': 1/8, '⅜': 3/8, '⅝': 5/8, '⅞': 7/8
  };

  // One amount, longest form first: "1 1/2", "1/2", "1½", "½", "1.5", "2"
  const AMOUNT = '(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d*\\s?[½⅓⅔¼¾⅛⅜⅝⅞]|\\d+(?:\\.\\d+)?)';

  // An amount or a range ("4-5", "1/4–1/2", "4 to 5") at the start of a line
  const QUANTITY = new RegExp(`^(${AMOUNT})(?:(\\s*[-–—]\\s*|\\s+to\\s+)(${AMOUNT}))?`);

  // Decimal to common fractions. Written as "1/2", because "½" is too small to
  // read in the site's font.
  const DECIMAL_TO_FRACTIONS = {
    '0.5': '1/2', '0.33': '1/3', '0.67': '2/3', '0.25': '1/4', '0.75': '3/4',
    '0.125': '1/8', '0.375': '3/8', '0.625': '5/8', '0.875': '7/8'
  };

  const FRACTION_TEXT = {
    '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4',
    '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8'
  };

  let currentScale = 1;
  let originalIngredients = new Map(); // Store original quantities
  let originalServings = null;

  /**
   * Parse a single amount and return its numeric value
   * Handles "1", "1.5", "1/2", "½", "1 1/2" and "1½"
   */
  function parseAmount(str) {
    const fraction = str.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
    if (fraction) {
      return Number(fraction[1] || 0) + Number(fraction[2]) / Number(fraction[3]);
    }

    const last = str.slice(-1);
    if (last in FRACTIONS) {
      return Number(str.slice(0, -1)) + FRACTIONS[last];
    }

    return parseFloat(str);
  }

  /**
   * Format a decimal number as a readable quantity
   * 0.5 → "1/2", 1.5 → "1 1/2", 2 → "2", etc.
   */
  function formatQuantity(num) {
    if (num === 0) return '';
    
    // Round to avoid floating point errors
    num = Math.round(num * 1000) / 1000;
    
    const whole = Math.floor(num);
    const decimal = num - whole;
    
    // No decimal part
    if (decimal === 0) {
      return whole.toString();
    }
    
    // Check if decimal matches a common fraction
    const decimalStr = decimal.toFixed(3);
    for (const [key, val] of Object.entries(DECIMAL_TO_FRACTIONS)) {
      if (Math.abs(parseFloat(key) - decimal) < 0.01) {
        return whole > 0 ? `${whole} ${val}` : val;
      }
    }
    
    // Fall back to decimal (rounded to 2 places)
    return num.toFixed(2).replace(/\.?0+$/, '');
  }

  /**
   * Extract the quantity from the start of an ingredient line
   * "3 cups flour" → "3"
   * "1½ tsp salt" → "1½"
   * "4–5 garlic cloves" → "4–5"
   */
  function extractQuantity(ingredientText) {
    const match = ingredientText.match(QUANTITY);
    return match ? match[0] : null;
  }

  /**
   * Scale an ingredient quantity; both ends of a range are scaled
   */
  function scaleQuantity(originalQty, scale) {
    const [, low, separator, high] = originalQty.match(QUANTITY);
    const scaled = formatQuantity(parseAmount(low) * scale);
    return high ? scaled + separator + formatQuantity(parseAmount(high) * scale) : scaled;
  }

  /**
   * Rewrite "½" as "1/2" and "1½" as "1 1/2" throughout the recipe
   */
  function spellOutFractions() {
    const body = document.querySelector('.recipe-body');
    if (!body) return;

    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.data.replace(/(\d?)\s?([½⅓⅔¼¾⅛⅜⅝⅞])/g, (match, digit, fraction) =>
        digit ? `${digit} ${FRACTION_TEXT[fraction]}` : match.replace(fraction, FRACTION_TEXT[fraction]));
      if (text !== node.data) node.data = text;
    }
  }

  /**
   * Initialize: store original ingredient quantities
   */
  function initializeIngredients() {
    const ingredientsList = document.querySelector('.recipe-body ul');
    
    if (!ingredientsList) return;
    
    const items = ingredientsList.querySelectorAll('li');
    originalIngredients.clear();
    
    items.forEach((item, index) => {
      const text = item.textContent.trim();
      const qty = extractQuantity(text);
      originalIngredients.set(index, {
        original: text,
        quantity: qty
      });
    });
  }

  /**
   * Update ingredient quantities based on current scale
   */
  function updateIngredients() {
    const ingredientsList = document.querySelector('.recipe-body ul');
    
    if (!ingredientsList) return;
    
    const items = ingredientsList.querySelectorAll('li');
    
    items.forEach((item, index) => {
      const data = originalIngredients.get(index);
      if (!data) return;
      
      const { original, quantity } = data;
      
      if (currentScale === 1) {
        // Back to original
        item.textContent = original;
      } else if (quantity) {
        // Scale the quantity
        item.textContent = scaleQuantity(quantity, currentScale) + original.substring(quantity.length);
      } else {
        // No quantity to scale
        item.textContent = original;
      }
    });
  }

  /**
   * Update the "Serves" count
   */
  function updateServings() {
    const servesElement = document.querySelector('[itemprop="recipeYield"]');
    
    if (!servesElement) return;
    
    if (!originalServings) {
      originalServings = servesElement.textContent.trim();
    }
    
    if (currentScale === 1) {
      servesElement.textContent = originalServings;
    } else {
      // Try to extract number from "4 servings" format
      const match = originalServings.match(/^(\d+)/);
      if (match) {
        const originalCount = parseInt(match[1]);
        const scaled = Math.round(originalCount * currentScale);
        const label = originalServings.substring(match[0].length);
        servesElement.textContent = `${scaled}${label}`;
      }
    }
  }

  /**
   * Handle scale button clicks
   */
  function setupScaleButtons() {
    const buttons = document.querySelectorAll('.scale-btn');
    
    buttons.forEach(btn => {
      btn.addEventListener('click', function() {
        const scale = parseFloat(this.getAttribute('data-scale'));
        
        // Update active state
        buttons.forEach(b => {
          b.classList.toggle('active', b === this);
          b.setAttribute('aria-pressed', String(b === this));
        });
        
        // Update scale
        currentScale = scale;
        updateIngredients();
        updateServings();
        
        // Scroll to ingredients
        const body = document.querySelector('.recipe-body');
        if (body) {
          body.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /**
   * Initialize on page load
   */
  document.addEventListener('DOMContentLoaded', function() {
    spellOutFractions();
    initializeIngredients();
    setupScaleButtons();
  });
})();
