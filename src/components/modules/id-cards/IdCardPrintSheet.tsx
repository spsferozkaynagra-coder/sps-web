import React from 'react';
import { SchoolIdCard, type IdCardData, type IdCardSchoolMeta, type CardOrientation, type CardTheme } from '../../common/SchoolIdCard';

interface IdCardPrintSheetProps {
  sheetRef: React.RefObject<HTMLDivElement | null>;
  printSheetMode: 'front' | 'back' | 'both';
  cardsToPrint: IdCardData[];
  school: IdCardSchoolMeta | null;
  orientation: CardOrientation;
  themePreset: CardTheme;
  showFullCnic: boolean;
  verifyBaseUrl: string;
}

export const IdCardPrintSheet: React.FC<IdCardPrintSheetProps> = ({
  sheetRef,
  printSheetMode,
  cardsToPrint,
  school,
  orientation,
  themePreset,
  showFullCnic,
  verifyBaseUrl
}) => {
  return (
    <div id="printable-id-cards-sheet" ref={sheetRef} className="hidden print:block" data-printable-document="true">
      {printSheetMode === 'both' ? (
        <div>
          {cardsToPrint.map((card) => (
            <div key={`pair-${card.cardKey}`} className="id-print-pair">
              <div className="id-crop-wrap">
                <SchoolIdCard card={card} school={school} side="front" orientation={orientation} themePreset={themePreset} showFullCnic={showFullCnic} verifyBaseUrl={verifyBaseUrl} printMode />
              </div>
              <div className="id-crop-wrap">
                <SchoolIdCard card={card} school={school} side="back" orientation={orientation} themePreset={themePreset} showFullCnic={showFullCnic} verifyBaseUrl={verifyBaseUrl} printMode />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="id-print-grid">
          {cardsToPrint.map((card) => (
            <div key={`sheet-${printSheetMode}-${card.cardKey}`} className="id-crop-wrap">
              <SchoolIdCard card={card} school={school} side={printSheetMode} orientation={orientation} themePreset={themePreset} showFullCnic={showFullCnic} verifyBaseUrl={verifyBaseUrl} printMode />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
