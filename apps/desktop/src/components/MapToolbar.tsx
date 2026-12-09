import { ArrowLeft, Minus, Plus, Search } from 'lucide-react';
import { useMarks } from '../contexts/MarksContext';
import { useWorkspace, useWorkspaceDispatch } from '../contexts/WorkspaceContext';
import { searchShortcut } from '../lib/platform';
import { Button } from './ui/Button';

type Props = {
  zoom: number;
  onZoom(value: number): void;
};

export const MapToolbar = ({ zoom, onZoom }: Props) => {
  const { pending } = useMarks();
  const { selectedId } = useWorkspace();
  const dispatch = useWorkspaceDispatch();

  return (
    <div className="map-toolbar">
      <Button
        icon={selectedId ? <ArrowLeft size={13} /> : undefined}
        className="breadcrumb"
        disabled={pending || !selectedId}
        onClick={() => dispatch({ type: 'select', id: null })}
      >
        나의 맥락
      </Button>
      <span>{selectedId ? '부모와 직접 연결한 맥락' : '최상위 맥락'}</span>
      <div className="zoom-controls">
        <Button
          variant="icon"
          disabled={pending}
          aria-label={`맥락 검색 (${searchShortcut})`}
          title={`맥락 검색 · ${searchShortcut}`}
          onClick={() => dispatch({ type: 'search', open: true })}
          icon={<Search size={14} />}
        />
        <Button
          variant="icon"
          aria-label="지도 축소"
          disabled={zoom <= 0.8}
          onClick={() => onZoom(Math.max(0.8, zoom - 0.1))}
          icon={<Minus size={13} />}
        />
        <Button
          variant="icon"
          aria-label="지도 확대"
          disabled={zoom >= 1.4}
          onClick={() => onZoom(Math.min(1.4, zoom + 0.1))}
          icon={<Plus size={13} />}
        />
      </div>
    </div>
  );
};
