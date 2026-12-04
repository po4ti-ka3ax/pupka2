// src/components/FarmerProfileForm.jsx — фермер редактирует «О себе» и регион (PUT /api/farmers/me).
// id в запросе нет: сервер берёт его из токена, поэтому чужой профиль так не изменить
import { useState } from 'react';
import { apiFetch, errorMessages } from '../api.js';

export default function FarmerProfileForm({ farmer, onSaved }) {
  const [bio, setBio] = useState(farmer.bio ?? '');
  const [region, setRegion] = useState(farmer.region ?? '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors([]);
    try {
      const updated = await apiFetch('/farmers/me', { method: 'PUT', body: JSON.stringify({ bio, region }) });
      onSaved?.(updated);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <h3>Мой профиль</h3>
      <label htmlFor="farmer-region">Регион</label>
      <input id="farmer-region" maxLength={100} value={region} onChange={(e) => setRegion(e.target.value)} />
      <label htmlFor="farmer-bio">О себе</label>
      <textarea id="farmer-bio" maxLength={1000} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
      <button type="submit" disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить профиль'}</button>
      {errors.length > 0 && (
        <div role="alert" className="error">
          {errors.map((m) => <p key={m}>{m}</p>)}
        </div>
      )}
    </form>
  );
}
