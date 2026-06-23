use sha2::{Sha256, Digest};
use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce, aead::generic_array::GenericArray
};
use rand::RngCore;

pub fn derive_key(password: &str, salt: &str) -> [u8; 32] {
    let mut hasher = Sha256::new();
    hasher.update(password.as_bytes());
    hasher.update(salt.as_bytes());
    let result = hasher.finalize();
    let mut key = [0u8; 32];
    key.copy_from_slice(&result);
    key
}

pub fn encrypt_data(plaintext: &str, key: &[u8; 32]) -> Result<String, String> {
    let cipher = Aes256Gcm::new(GenericArray::from_slice(key));
    let mut nonce_bytes = [0u8; 12];
    rand::thread_rng().fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);
    
    let ciphertext = cipher
        .encrypt(nonce, plaintext.as_bytes())
        .map_err(|e| format!("Encryption failure: {}", e))?;
        
    let mut result = nonce_bytes.to_vec();
    result.extend_from_slice(&ciphertext);
    Ok(hex::encode(result))
}

pub fn decrypt_data(hex_ciphertext: &str, key: &[u8; 32]) -> Result<String, String> {
    let encrypted_bytes = hex::decode(hex_ciphertext)
        .map_err(|e| format!("Failed to decode hex ciphertext: {}", e))?;
        
    if encrypted_bytes.len() < 12 {
        return Err("Ciphertext too short (missing nonce)".to_string());
    }
    
    let (nonce_bytes, ciphertext) = encrypted_bytes.split_at(12);
    let cipher = Aes256Gcm::new(GenericArray::from_slice(key));
    let nonce = Nonce::from_slice(nonce_bytes);
    
    let plaintext_bytes = cipher
        .decrypt(nonce, ciphertext)
        .map_err(|e| format!("Decryption failure: {}", e))?;
        
    String::from_utf8(plaintext_bytes)
        .map_err(|e| format!("Decrypted data is not valid UTF-8: {}", e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_encryption_roundtrip() {
        let password = "my_master_password";
        let salt = "random_salt_123";
        let key = derive_key(password, salt);
        let secret = "my_super_secret_password_123!";
        
        let encrypted = encrypt_data(secret, &key).unwrap();
        let decrypted = decrypt_data(&encrypted, &key).unwrap();
        
        assert_eq!(secret, decrypted);
    }
}
