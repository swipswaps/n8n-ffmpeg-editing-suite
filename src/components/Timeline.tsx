import { ManagedMediaFile } from '@/hooks/useMediaManager';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Film, Video } from 'lucide-react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';

interface TimelineProps {
  selectedMedia: ManagedMediaFile[];
  onMediaReorder: (reorderedMedia: ManagedMediaFile[]) => void;
}

export const Timeline = ({ selectedMedia, onMediaReorder }: TimelineProps) => {
  const handleOnDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const items = Array.from(selectedMedia);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    onMediaReorder(items);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Film className="h-5 w-5 mr-2" />
          Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        <DragDropContext onDragEnd={handleOnDragEnd}>
          <Droppable droppableId="timeline" direction="horizontal">
            {(provided) => (
              <div
                className="flex space-x-2 p-2 bg-muted rounded-lg overflow-x-auto"
                {...provided.droppableProps}
                ref={provided.innerRef}
              >
                {selectedMedia.length > 0 ? (
                  selectedMedia.map((file, index) => (
                    <Draggable key={file.id} draggableId={file.id} index={index}>
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className="relative flex-shrink-0 w-32 h-20 bg-card rounded-lg flex items-center justify-center group"
                        >
                          {file.thumbnail ? (
                            <img src={file.thumbnail} alt={file.name} className="h-full w-full object-cover rounded-lg" />
                          ) : (
                            <Video className="h-8 w-8 text-muted-foreground" />
                          )}
                          <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 rounded-b-lg flex justify-between">
                            <span className="truncate">{file.name}</span>
                            <span>{file.duration}</span>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))
                ) : (
                  <div className="h-20 flex items-center justify-center w-full text-muted-foreground">
                    <p>Select media to add it to the timeline</p>
                  </div>
                )}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </CardContent>
    </Card>
  );
};
