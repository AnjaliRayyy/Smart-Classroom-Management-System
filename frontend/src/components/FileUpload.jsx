import React, { useRef, useState } from 'react';
import { Paperclip, FileText } from 'lucide-react';

const ACCEPTED = '.pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.gif';
const MAX_MB = 10;

/**
 * FileUpload — drag-and-drop file upload component.
 * @param {{
 *   onFileSelect: (file: File) => void,
 *   accept?: string,
 *   maxSizeMB?: number,
 *   label?: string
 * }} props
 */
export default function FileUpload({
  onFileSelect,
  accept = ACCEPTED,
  maxSizeMB = MAX_MB,
  label = 'Drag & drop a file here, or click to browse',
}) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  const validate = (file) => {
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File size must be under ${maxSizeMB}MB`);
      return false;
    }
    setError('');
    return true;
  };

  const handleFile = (file) => {
    if (!file) return;
    if (!validate(file)) return;
    setSelected(file);
    onFileSelect(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const onInputChange = (e) => handleFile(e.target.files[0]);

  return (
    <div>
      <div
        className={`file-upload-zone${dragOver ? ' drag-over' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
      >
        <div className="file-upload-icon" style={{ display: 'flex', justifyContent: 'center' }}><Paperclip size={26} /></div>
        <div className="file-upload-label">{label}</div>
        <div style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: 'var(--text-muted)' }}>
          Max {maxSizeMB}MB · PDF, DOCX, PPTX, Images
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: 'none' }}
        onChange={onInputChange}
      />
      {selected && (
        <div className="file-info">
          <FileText size={16} /> <span>{selected.name}</span>
          <span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>
            {(selected.size / 1024).toFixed(1)} KB
          </span>
          <button
            className="btn-icon"
            onClick={(e) => { e.stopPropagation(); setSelected(null); onFileSelect(null); }}
          >×</button>
        </div>
      )}
      {error && <div className="form-error">{error}</div>}
    </div>
  );
}
