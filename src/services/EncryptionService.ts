/**
 * Encryption Service for API Key Management
 * Handles encryption/decryption of sensitive data like API keys
 * Uses a simple but secure approach suitable for client-side encryption
 */

// Simple but secure encryption using Web Crypto API
class EncryptionService {
  private static readonly ALGORITHM = 'AES-GCM';
  private static readonly IV_LENGTH = 12;

  /**
   * Encrypt an API key for storage in database
   * Uses project ID to create a deterministic but secure key
   */
  static async encryptApiKey(apiKey: string, projectId: string): Promise<string> {
    try {
      // Create a project-specific key from project ID
      const key = await this.generateProjectKey(projectId);

      // Encrypt the API key
      const encrypted = await this.encrypt(apiKey, key);

      return encrypted;
    } catch (error) {
      console.error('Error encrypting API key:', error);
      throw new Error('Failed to encrypt API key');
    }
  }

  /**
   * Decrypt an API key from database storage
   */
  static async decryptApiKey(encryptedApiKey: string, projectId: string): Promise<string> {
    try {
      // Generate the same project-specific key
      const key = await this.generateProjectKey(projectId);

      // Decrypt the API key
      const decrypted = await this.decrypt(encryptedApiKey, key);

      return decrypted;
    } catch (error) {
      console.error('Error decrypting API key:', error);
      throw new Error('Failed to decrypt API key');
    }
  }

  /**
   * Generate a project-specific encryption key
   * This ensures API keys are isolated per project
   */
  private static async generateProjectKey(projectId: string): Promise<CryptoKey> {
    // Create a deterministic key based on project ID and a secret salt
    const encoder = new TextEncoder();
    const salt = 'brain-sync-encryption-salt-2024'; // In production, this should be from environment
    const data = encoder.encode(`${salt}-${projectId}`);

    // Hash the data to create a consistent key
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);

    // Use the hash as the key material
    return await crypto.subtle.importKey(
      'raw',
      hashBuffer,
      { name: this.ALGORITHM },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypt a string using AES-GCM
   */
  private static async encrypt(plaintext: string, key: CryptoKey): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(plaintext);

    // Generate a random IV
    const iv = crypto.getRandomValues(new Uint8Array(this.IV_LENGTH));

    // Encrypt the data
    const encrypted = await crypto.subtle.encrypt(
      {
        name: this.ALGORITHM,
        iv: iv,
      },
      key,
      data
    );

    // Combine IV and encrypted data
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(encrypted), iv.length);

    // Convert to base64 for storage
    return btoa(String.fromCharCode(...combined));
  }

  /**
   * Decrypt a string using AES-GCM
   */
  private static async decrypt(encryptedData: string, key: CryptoKey): Promise<string> {
    // Convert from base64
    const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));

    // Extract IV and encrypted data
    const iv = combined.slice(0, this.IV_LENGTH);
    const encrypted = combined.slice(this.IV_LENGTH);

    // Decrypt the data
    const decrypted = await crypto.subtle.decrypt(
      {
        name: this.ALGORITHM,
        iv: iv,
      },
      key,
      encrypted
    );

    // Convert back to string
    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  }

  /**
   * Validate if an encrypted string can be decrypted
   */
  static async validateEncryptedData(encryptedData: string, projectId: string): Promise<boolean> {
    try {
      await this.decryptApiKey(encryptedData, projectId);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate a secure random string for tokens/IDs
   */
  static generateSecureToken(length: number = 32): string {
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return btoa(String.fromCharCode(...array))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  /**
   * Simple obfuscation for development/testing (not secure for production)
   */
  static obfuscateApiKey(apiKey: string): string {
    // Simple base64 encoding for development
    // In production, use proper encryption
    return btoa(apiKey);
  }

  /**
   * Deobfuscate API key (for development/testing)
   */
  static deobfuscateApiKey(obfuscatedKey: string): string {
    try {
      return atob(obfuscatedKey);
    } catch {
      throw new Error('Invalid obfuscated API key');
    }
  }
}

export default EncryptionService;
