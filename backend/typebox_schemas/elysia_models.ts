import Elysia from "elysia";

import { blogPostElysiaModels } from "./blog_post_models";
import { enumElysiaModels } from "./enums";
import { propertyCommentElysiaModels } from "./property_comment_models";
import { propertyElysiaModels } from "./property_models";
import { elysiaUtilityModels } from "./utility_types";
import { wishlistElysiaModels } from "./wishlist_models";

export const elysiaModels = new Elysia({ name: "elysia-models" })
	.use(elysiaUtilityModels)
	.use(enumElysiaModels)
	.use(propertyCommentElysiaModels)
	.use(propertyElysiaModels)
	.use(wishlistElysiaModels)
	.use(blogPostElysiaModels);
