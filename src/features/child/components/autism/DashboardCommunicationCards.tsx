import React, { useId, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { useAutismProfileStore } from 'features/child/store/autismProfileStore';
import CommunicationHelpBoard from './CommunicationHelpBoard';

interface Props {
  ownerId: string;
  isGuest: boolean;
}

export default function DashboardCommunicationCards({ ownerId, isGuest }: Props) {
  const [open, setOpen] = useState(false);
  const boardId = useId();
  const communication = useAutismProfileStore(state => (
    state.hydrationStatus === 'ready'
    && state.ownerId === ownerId
    && state.profile.childId === ownerId
      ? state.profile.communication
      : null
  ));

  if (!communication) return null;

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={boardId}
        className="child-launch-action child-launch-action--learn sm:col-span-2"
        onClick={() => setOpen(current => !current)}
      >
        <MessageSquare className="h-7 w-7" aria-hidden />
        <span><strong>Communication cards</strong><small>Show a phrase or hear it aloud</small></span>
      </button>
      <div id={boardId} hidden={!open} className="sm:col-span-2">
        {open && (
          <CommunicationHelpBoard
            ownerId={ownerId}
            quickButtons={communication.quickButtons}
            customPhrases={communication.customPhrases}
            isGuest={isGuest}
          />
        )}
      </div>
    </>
  );
}
