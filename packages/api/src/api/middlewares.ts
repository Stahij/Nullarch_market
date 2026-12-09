import { defineMiddlewares } from "@medusajs/medusa";
import { MercurModules } from "@mercurjs/types";
import { storeWishlistMiddlewares } from "./store/wishlist/middlewares";

type DashboardService = {
    getOptions: () => { disable?: boolean };
    getApp: () => (req: any, res: any, next: (error?: any) => void) => void;
};

function dashboardMiddleware(moduleKey: string) {
    return (req: any, res: any, next: (error?: any) => void) => {
        const service = req.scope.resolve(moduleKey) as DashboardService;
        if (service.getOptions().disable) {
            return next();
        }
        service.getApp()(req, res, next);
    };
}

export default defineMiddlewares({
    routes: [
        ...storeWishlistMiddlewares,
        {
            matcher: "*",
            method: ["GET"],
            middlewares: [
                (req: any, res: any, next: (error?: any) => void) => {
                    dashboardMiddleware(MercurModules.ADMIN_UI)(req, res, (error?: any) => {
                        if (error) return next(error);
                        dashboardMiddleware(MercurModules.VENDOR_UI)(req, res, next);
                    });
                },
            ],
        },
    ],
});
