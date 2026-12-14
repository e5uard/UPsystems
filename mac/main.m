#ifdef CROSS_BUILD
#include "Interfaces.h"
#else
#import <Cocoa/Cocoa.h>
#import <ImageIO/ImageIO.h>
#import <WebKit/WebKit.h>
#import <QuickLookThumbnailing/QuickLookThumbnailing.h>
#endif
#include <sys/stat.h>
#include <dispatch/dispatch.h>

typedef void (^Reply)(id, NSString *);
static NSString *const Channel = @"userplace";
static NSFileManager *fm(void){return [NSFileManager defaultManager];}
static dispatch_queue_t background(void){return dispatch_get_global_queue(0,0);}
static NSString *fileID(struct stat st){
    return [NSString stringWithFormat:@"f%llu-%lld-%ld",
            (unsigned long long)st.st_ino,(long long)st.st_birthtimespec.tv_sec,st.st_birthtimespec.tv_nsec];
}
static BOOL isLocal(NSURL *url){
    struct stat s;
    if(lstat(url.fileSystemRepresentation,&s)!=0 || !S_ISREG(s.st_mode))return NO;
    if(s.st_flags & 0x40000000u)return NO; // SF_DATALESS
    id status=nil;
    [url getResourceValue:&status forKey:NSURLUbiquitousItemDownloadingStatusKey error:NULL];
    return ![status isEqual:NSURLUbiquitousItemDownloadingStatusNotDownloaded];
}
static NSString *json(id obj){
    NSData *data=[NSJSONSerialization dataWithJSONObject:obj options:0 error:NULL];
    return [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
}
static NSString *urlData(NSData *data,NSString *type){
    if(!data)return @"";
    return [NSString stringWithFormat:@"data:%@;base64,%@",type,[data base64EncodedStringWithOptions:0]];
}
static NSString *readText(NSURL *url){
    return [NSString stringWithContentsOfURL:url encoding:NSUTF8StringEncoding error:NULL];
}
@interface Desk : WKWebView
@end
@interface App : NSObject <NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKNavigationDelegate>
@property(strong) NSWindow *window;
@property(strong) Desk *web;
@property(strong) NSURL *state;
@property(strong) NSURL *locations;
@property(strong) NSMutableDictionary *registry;
@property(strong) NSMutableDictionary *folders;
@property BOOL scanning;
-(void)scan:(NSArray *)urls refresh:(BOOL)refresh method:(NSString *)method;
@end

@implementation Desk
-(NSArray *)fileURLs:(id<NSDraggingInfo>)sender {
    return [[sender draggingPasteboard] readObjectsForClasses:@[[NSURL class]] options:@{NSPasteboardURLReadingFileURLsOnlyKey:@YES}];
}
-(NSDragOperation)draggingEntered:(id<NSDraggingInfo>)sender {
    return [self fileURLs:sender].count?NSDragOperationCopy:NSDragOperationNone;
}
-(NSDragOperation)draggingUpdated:(id<NSDraggingInfo>)sender {return [self draggingEntered:sender];}
-(BOOL)prepareForDragOperation:(id<NSDraggingInfo>)sender{return [self fileURLs:sender].count>0;}
-(BOOL)performDragOperation:(id<NSDraggingInfo>)sender {
    NSArray *urls=[self fileURLs:sender];
    if(!urls.count)return NO;
    [(App *)[[NSApplication sharedApplication] delegate] scan:urls refresh:NO method:@"Drag and drop"];
    return YES;
}
@end

@implementation App
-(void)menu {
    NSMenu *bar=[NSMenu new];
    NSMenu *appMenu=[[NSMenu alloc] initWithTitle:@"UserPlace"];
    NSMenuItem *appItem=[NSMenuItem new];
    [bar addItem:appItem];
    [appItem setSubmenu:appMenu];
    [appMenu addItemWithTitle:@"Settings…" action:@selector(settings:) keyEquivalent:@","];
    [appMenu addItemWithTitle:@"Hide UserPlace" action:@selector(hide:) keyEquivalent:@"h"];
    [appMenu addItemWithTitle:@"Quit UserPlace" action:@selector(terminate:) keyEquivalent:@"q"];
    NSMenu *edit=[[NSMenu alloc] initWithTitle:@"Edit"];
    NSMenuItem *editItem=[NSMenuItem new];
    [bar addItem:editItem];[editItem setSubmenu:edit];
    [edit addItemWithTitle:@"Undo" action:@selector(undo:) keyEquivalent:@"z"];
    [edit addItemWithTitle:@"Cut" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];
    NSMenu *windowMenu=[[NSMenu alloc] initWithTitle:@"Window"];
    NSMenuItem *windowItem=[NSMenuItem new];
    [bar addItem:windowItem];[windowItem setSubmenu:windowMenu];
    [windowMenu addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [windowMenu addItemWithTitle:@"Close" action:@selector(performClose:) keyEquivalent:@"w"];
    [[NSApplication sharedApplication] setMainMenu:bar];
}
-(void)settings:(id)sender{[self.web evaluateJavaScript:@"settings()" completionHandler:nil];}
-(void)applicationDidFinishLaunching:(NSNotification *)n{
    [self menu];
    NSURL *support=[fm() URLForDirectory:NSApplicationSupportDirectory inDomain:NSUserDomainMask appropriateForURL:nil create:YES error:NULL];
    NSURL *dir=[support URLByAppendingPathComponent:@"UserPlace"];
    [fm() createDirectoryAtURL:dir withIntermediateDirectories:YES attributes:nil error:NULL];
    self.state=[dir URLByAppendingPathComponent:@"library.json"];
    self.locations=[dir URLByAppendingPathComponent:@"locations.plist"];
    NSDictionary *saved=[NSDictionary dictionaryWithContentsOfURL:self.locations];
    self.registry=[saved[@"files"] mutableCopy]?:[NSMutableDictionary new];
    self.folders=[saved[@"folders"] mutableCopy]?:[NSMutableDictionary new];
    WKWebViewConfiguration *config=[WKWebViewConfiguration new];
    [config.userContentController addScriptMessageHandlerWithReply:self contentWorld:[WKContentWorld pageWorld] name:Channel];
    NSRect rect=NSMakeRect(0,0,1240,805);
    self.window=[[NSWindow alloc] initWithContentRect:rect styleMask:15 backing:NSBackingStoreBuffered defer:NO];
    [self.window setReleasedWhenClosed:NO];
    [self.window setMinSize:NSMakeSize(780,520)];
    [self.window setTitle:@"UserPlace"];
    [self.window setTitleVisibility:NSWindowTitleHidden];
    [self.window setTitlebarAppearsTransparent:YES];
    [self.window setBackgroundColor:[NSColor blackColor]];
    [self.window setFrameAutosaveName:@"UserPlace.Main"];
    [self.window center];
    self.web=[[Desk alloc] initWithFrame:rect configuration:config];
    [self.web setNavigationDelegate:self];
    [self.web registerForDraggedTypes:@[NSPasteboardTypeFileURL]];
    [self.window setContentView:self.web];
    NSURL *assets=[[[NSBundle mainBundle] resourceURL] URLByAppendingPathComponent:@"web"];
    [self.web loadFileURL:[assets URLByAppendingPathComponent:@"index.html"] allowingReadAccessToURL:assets];
    [self.window makeKeyAndOrderFront:nil];
    [[NSApplication sharedApplication] activateIgnoringOtherApps:YES];
}
-(void)webView:(WKWebView *)web decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))handler{
    NSURL *url=action.request.URL;
    NSURL *home=[[[NSBundle mainBundle] resourceURL] URLByAppendingPathComponent:@"web/index.html"];
    handler(url.isFileURL && [url.path isEqual:home.path]?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
-(BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app{return YES;}

-(void)deliver:(NSArray *)files root:(NSDictionary *)root done:(BOOL)done refresh:(BOOL)refresh{
    NSString *js=[NSString stringWithFormat:@"window.receiveFiles(...%@)",json(@[root,files,@(done),@(refresh)])];
    dispatch_async(dispatch_get_main_queue(),^{
        for(NSDictionary *x in files)self.registry[x[@"id"]]=x[@"path"];
        if(done){
            self.scanning=NO;
            NSDictionary *snapshot=@{@"files":[self.registry copy],@"folders":[self.folders copy]};
            dispatch_async(background(),^{[snapshot writeToURL:self.locations atomically:YES];});
        }
        [self.web evaluateJavaScript:js completionHandler:nil];
    });
}
-(void)scan:(NSArray *)urls refresh:(BOOL)refresh method:(NSString *)method{
    if(self.scanning||!urls.count)return;
    self.scanning=YES;
    dispatch_async(background(),^{
        @autoreleasepool {
            NSURL *first=urls[0];
            BOOL folder=NO;
            [fm() fileExistsAtPath:first.path isDirectory:&folder];
            folder=folder&&urls.count==1;
            NSString *key=@"files";
            if(folder){
                __block NSString *match=nil;
                dispatch_sync(dispatch_get_main_queue(),^{
                    for(NSString *candidate in self.folders)if([self.folders[candidate] isEqual:first.path]){match=candidate;break;}
                    if(!match)match=[@"root" stringByAppendingString:[[NSUUID UUID] UUIDString]];
                    self.folders[match]=first.path;
                });
                key=match;
            }
            NSString *name=folder?first.lastPathComponent:@"Selected files";
            NSDictionary *root=@{@"id":key,@"name":name,@"local":@YES,@"method":method};
            NSMutableArray *batch=[NSMutableArray new];
            for(NSURL *url in urls){
                BOOL directory=NO;[fm() fileExistsAtPath:url.path isDirectory:&directory];
                id sequence=directory?[fm() enumeratorAtURL:url includingPropertiesForKeys:@[NSURLIsDirectoryKey,NSURLIsSymbolicLinkKey] options:NSDirectoryEnumerationSkipsHiddenFiles|NSDirectoryEnumerationSkipsPackageDescendants errorHandler:nil]:@[url];
                for(NSURL *child in sequence)@autoreleasepool {
                    struct stat st;
                    if(lstat(child.fileSystemRepresentation,&st)||!S_ISREG(st.st_mode))continue;
                    NSString *file=child.lastPathComponent;
                    NSString *sub=name;
                    if(directory){
                        NSString *base=url.URLByDeletingLastPathComponent.path;
                        NSString *parent=child.URLByDeletingLastPathComponent.path;
                        NSString *relative=[parent substringFromIndex:base.length+([base isEqual:@"/"]?0:1)];
                        sub=folder?relative:[name stringByAppendingPathComponent:relative];
                    }
                    [batch addObject:@{@"id":fileID(st),@"name":file,@"folder":sub,@"root":key,
                        @"size":@(st.st_size),@"path":child.path,@"cloud":@(!isLocal(child)),
                        @"modified":@(st.st_mtimespec.tv_sec*1000LL+st.st_mtimespec.tv_nsec/1000000)}];
                    if(batch.count==256){
                        [self deliver:[batch copy] root:root done:NO refresh:refresh];
                        [batch removeAllObjects];
                    }
                }
            }
            [self deliver:[batch copy] root:root done:YES refresh:refresh];
        }
    });
}
-(void)preview:(NSURL *)url full:(BOOL)full text:(BOOL)text reply:(Reply)reply{
    dispatch_async(background(),^{
        @autoreleasepool {
            if(!isLocal(url)){dispatch_async(dispatch_get_main_queue(),^{reply(@"",nil);});return;}
            if(text){
                NSFileHandle *handle=[NSFileHandle fileHandleForReadingFromURL:url error:NULL];
                NSData *data=[handle readDataUpToLength:full?160000:600 error:NULL];
                [handle closeFile];
                NSString *result=data?[[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]:nil;
                if(!result && data)result=[[NSString alloc] initWithData:data encoding:NSISOLatin1StringEncoding];
                dispatch_async(dispatch_get_main_queue(),^{reply(result?:@"",nil);});return;
            }
            NSString *ext=url.pathExtension.lowercaseString;
            NSString *mime=(@{@"mp4":@"video/mp4",@"m4v":@"video/mp4",@"mov":@"video/quicktime",@"webm":@"video/webm",
              @"mp3":@"audio/mpeg",@"wav":@"audio/wav",@"ogg":@"audio/ogg",@"flac":@"audio/flac",@"m4a":@"audio/mp4",@"aiff":@"audio/aiff"})[ext];
            if(full&&mime){
                struct stat st;
                NSString *result=(!lstat(url.fileSystemRepresentation,&st)&&st.st_size<=32LL*1024*1024)?urlData([NSData dataWithContentsOfURL:url],mime):@"";
                dispatch_async(dispatch_get_main_queue(),^{reply(result,nil);});return;
            }
            double dim=full?1700:440;
            QLThumbnailGenerationRequest *req=[[QLThumbnailGenerationRequest alloc] initWithFileAtURL:url size:NSMakeSize(dim,dim) scale:1 representationTypes:QLThumbnailGenerationRequestRepresentationTypeAll];
            [[QLThumbnailGenerator sharedGenerator] generateBestRepresentationForRequest:req completionHandler:^(QLThumbnailRepresentation *rep,NSError *error){
                NSString *result=@"";
                if(rep.CGImage){
                    NSBitmapImageRep *bitmap=[[NSBitmapImageRep alloc] initWithCGImage:rep.CGImage];
                    result=urlData([bitmap representationUsingType:NSBitmapImageFileTypeJPEG properties:@{NSImageCompressionFactor:@0.87}],@"image/jpeg");
                }
                dispatch_async(dispatch_get_main_queue(),^{reply(result,nil);});
            }];
        }
    });
}
-(void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message replyHandler:(Reply)reply {
    if(!message.frameInfo.isMainFrame){reply(nil,@"Main frame required");return;}
    NSDictionary *m=message.body;
    NSString *cmd=m[@"cmd"];
    if([cmd isEqual:@"read"]){reply(readText(self.state)?:@"",nil);return;}
    if([cmd isEqual:@"write"]){
        dispatch_async(background(),^{
            BOOL ok=[m[@"json"] writeToURL:self.state atomically:YES encoding:NSUTF8StringEncoding error:NULL];
            dispatch_async(dispatch_get_main_queue(),^{reply(@(ok),ok?nil:@"Save failed");});
        });return;
    }
    if([cmd isEqual:@"title"]){
        [self.window setTitle:m[@"title"]];
        [self.window setBackgroundColor:[m[@"light"] boolValue]?[NSColor whiteColor]:[NSColor blackColor]];
        reply(@YES,nil);return;
    }
    if([cmd isEqual:@"feel"]){
        NSString *key=m[@"key"];
        long pattern=[key isEqual:@"connect"]?NSHapticFeedbackPatternLevelChange:
            ([@[@"open",@"close",@"switch"] containsObject:key]?NSHapticFeedbackPatternGeneric:NSHapticFeedbackPatternAlignment);
        [[NSHapticFeedbackManager defaultPerformer] performFeedbackPattern:pattern performanceTime:NSHapticFeedbackPerformanceTimeNow];
        reply(@YES,nil);return;
    }
    if([cmd isEqual:@"copy"]){
        NSPasteboard *p=[NSPasteboard generalPasteboard];[p clearContents];[p setString:m[@"text"] forType:NSPasteboardTypeString];
        reply(@YES,nil);return;
    }
    if([cmd isEqual:@"link"]){
        NSURL *url=[NSURL URLWithString:m[@"url"]];
        if([@[@"https",@"http"] containsObject:url.scheme.lowercaseString])[[NSWorkspace sharedWorkspace] openURL:url];
        reply(@YES,nil);return;
    }
    if([cmd isEqual:@"bundledImage"]){
        NSString *name=m[@"name"];
        if(![name.lastPathComponent isEqual:name]){
            reply(nil,@"Invalid preview");return;
        }
        NSURL *media=[[[NSBundle mainBundle] resourceURL] URLByAppendingPathComponent:@"web/media"];
        NSURL *url=[media URLByAppendingPathComponent:name];
        if(![url.pathExtension isEqual:@"webp"]||!isLocal(url)){reply(nil,@"Preview unavailable");return;}
        reply(urlData([NSData dataWithContentsOfURL:url],@"image/webp"),nil);return;
    }
    if([cmd isEqual:@"export"]){
        NSSavePanel *panel=[NSSavePanel savePanel];[panel setNameFieldStringValue:[m[@"name"] lastPathComponent]];
        [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse result){
            if(result!=NSModalResponseOK){reply(@NO,nil);return;}
            BOOL success=[m[@"content"] writeToURL:panel.URL atomically:YES encoding:NSUTF8StringEncoding error:NULL];
            reply(@(success),success?nil:@"Write failed");
        }];return;
    }
    if([cmd isEqual:@"choose"]||[cmd isEqual:@"import"]){
        BOOL folder=[m[@"folder"] boolValue],load=[cmd isEqual:@"import"];
        NSOpenPanel *panel=[NSOpenPanel openPanel];[panel setCanChooseFiles:!folder];[panel setCanChooseDirectories:folder];
        [panel setAllowsMultipleSelection:!load&&!folder];
        [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse result){
            if(result!=NSModalResponseOK){reply(@"" ,nil);return;}
            if(load){reply(readText(panel.URL)?:@"",nil);return;}
            if(self.scanning){reply(nil,@"Wait for indexing to finish.");return;}
            [self scan:panel.URLs refresh:NO method:folder?@"Folder picker":@"File picker"];reply(@YES,nil);
        }];return;
    }
    if([cmd isEqual:@"rescan"]){
        NSString *path=self.folders[m[@"root"]];
        if(path&&[fm() fileExistsAtPath:path]&&!self.scanning){
            [self scan:@[[NSURL fileURLWithPath:path]] refresh:YES method:@"Folder refresh"];reply(@YES,nil);
        }else reply(nil,@"Choose the original folder again.");
        return;
    }
    // Never use a path supplied by the page or an imported JSON file for native file access.
    NSString *path=self.registry[m[@"id"]];struct stat st;
    if(!path||lstat(path.fileSystemRepresentation,&st)||!S_ISREG(st.st_mode)||![fileID(st) isEqual:m[@"id"]]){
        reply(nil,@"Refresh the folder to find this file.");return;
    }
    NSURL *url=[NSURL fileURLWithPath:path];
    if([cmd isEqual:@"dimensions"]){
        dispatch_async(background(),^{
            @autoreleasepool {
                NSString *result=@"";
                CGImageSourceRef source=isLocal(url)?CGImageSourceCreateWithURL((__bridge CFURLRef)url,NULL):NULL;
                if(source){
                    NSDictionary *metadata=(__bridge_transfer NSDictionary *)CGImageSourceCopyPropertiesAtIndex(source,0,NULL);
                    id w=metadata[(__bridge NSString *)kCGImagePropertyPixelWidth];
                    id h=metadata[(__bridge NSString *)kCGImagePropertyPixelHeight];
                    if(w&&h)result=[NSString stringWithFormat:@"%@ × %@",w,h];
                    CFRelease(source);
                }
                dispatch_async(dispatch_get_main_queue(),^{reply(result,nil);});
            }
        });return;
    }
    if([cmd isEqual:@"preview"]){
        [self preview:url full:[m[@"full"] boolValue] text:[m[@"text"] boolValue] reply:reply];return;
    }
    if([cmd isEqual:@"fetch"]){
        BOOL success=[fm() startDownloadingUbiquitousItemAtURL:url error:NULL];
        reply(success?@"Download requested. Refresh the folder when ready.":@"Download in Finder, then refresh the folder.",nil);return;
    }
    if([cmd isEqual:@"copyFile"]){
        NSPasteboard *p=[NSPasteboard generalPasteboard];
        [p clearContents];
        BOOL success=[p writeObjects:@[url]];
        reply(success?@"File copied to clipboard.":@"Couldn’t copy this file.",nil);return;
    }
    if([cmd isEqual:@"reveal"]||[cmd isEqual:@"original"]){
        if([cmd isEqual:@"original"]&&[@[@"jpg",@"jpeg",@"png",@"gif",@"avif",@"heic",@"tiff",@"pdf",@"mp3",@"mp4",@"mov",@"wav",@"txt",@"md",@"m4a",@"webp",@"aiff",@"webm",@"flac"] containsObject:url.pathExtension.lowercaseString]){
            [[NSWorkspace sharedWorkspace] openURL:url];reply(@"",nil);return;
        }
        [[NSWorkspace sharedWorkspace] activateFileViewerSelectingURLs:@[url]];
        reply([cmd isEqual:@"original"]?@"Choose an app in Finder to open this file.":@"",nil);return;
    }
    reply(nil,@"Unsupported request");
}
@end
int main(int argc,const char *argv[]){
    @autoreleasepool{
        NSApplication *app=[NSApplication sharedApplication];
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        __attribute__((objc_precise_lifetime)) App *delegate=[App new];
        [app setDelegate:delegate];
        [app run];
    }
    return 0;
}
