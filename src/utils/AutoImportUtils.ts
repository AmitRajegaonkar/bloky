import { KeyboardDefinitionSchema } from '../gen/types/KeyboardDefinition';

/**
 * Loads the amark keyboard definition from the assets folder
 * @returns Promise<KeyboardDefinitionSchema | null>
 */
export const loadAmarkKeyboardDefinition = async (): Promise<KeyboardDefinitionSchema | null> => {
  try {
    const response = await fetch('/assets/amark/keyboard.json');
    if (!response.ok) {
      console.error('Failed to load amark keyboard definition:', response.statusText);
      return null;
    }
    
    const keyboardDefinition: KeyboardDefinitionSchema = await response.json();
    
    // Validate the keyboard definition structure
    if (!keyboardDefinition.name || !keyboardDefinition.vendorId || !keyboardDefinition.productId) {
      console.error('Invalid keyboard definition structure');
      return null;
    }
    
    return keyboardDefinition;
  } catch (error) {
    console.error('Error loading amark keyboard definition:', error);
    return null;
  }
};

/**
 * Checks if the connected keyboard matches the amark keyboard definition
 * @param keyboardInfo - Information about the connected keyboard
 * @param keyboardDefinition - The amark keyboard definition
 * @returns boolean
 */
export const isAmarkKeyboard = (
  keyboardInfo: { vendorId: number; productId: number; productName: string } | null,
  keyboardDefinition: KeyboardDefinitionSchema
): boolean => {
  if (!keyboardInfo || !keyboardDefinition) {
    console.log('isAmarkKeyboard: missing data', { keyboardInfo, keyboardDefinition });
    return false;
  }
  
  const vendorId = typeof keyboardDefinition.vendorId === 'string' 
    ? parseInt(keyboardDefinition.vendorId, 16) 
    : keyboardDefinition.vendorId;
  const productId = typeof keyboardDefinition.productId === 'string' 
    ? parseInt(keyboardDefinition.productId, 16) 
    : keyboardDefinition.productId;
  
  console.log('isAmarkKeyboard comparison:', {
    keyboardInfo: { vendorId: keyboardInfo.vendorId, productId: keyboardInfo.productId },
    amarkDefinition: { vendorId, productId },
    vendorMatch: keyboardInfo.vendorId === vendorId,
    productMatch: keyboardInfo.productId === productId
  });
  
  return keyboardInfo.vendorId === vendorId && keyboardInfo.productId === productId;
};
